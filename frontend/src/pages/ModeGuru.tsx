import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  Check,
  Database,
  Disc3,
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ScrollText,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { sound } from "@/lib/sound";
import {
  GAME_MODE_LIST,
  type Angel,
  type ResetResult,
  type Score,
  type TeacherStatus,
  type Verse,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type ConfirmDelete = { kind: "verse" | "angel" | "score"; id: string; label: string };

// ------------------------------------------------------------------ PIN gate
function PinDialog({
  open,
  onOpenChange,
  onUnlocked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlocked: () => void;
}) {
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await apiPost<TeacherStatus>("/auth/pin-login", { pin });
      onUnlocked();
      toast.success("Selamat datang, Guru! Mode Database aktif.");
    } catch (e) {
      setPinError(true);
      const detail =
        e instanceof ApiError && e.body && typeof e.body === "object" && "detail" in e.body
          ? String((e.body as { detail: unknown }).detail)
          : "PIN salah! Coba lagi.";
      toast.error(detail);
      setPin("");
      window.setTimeout(() => setPinError(false), 600);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" data-testid="pin-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <Lock className="size-5 text-emerald-600" />
            Mode Guru / Database
          </DialogTitle>
          <DialogDescription>
            Masukkan PIN guru untuk membuka konsol kelola bank soal & rekap nilai siswa.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            data-testid="pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="PIN 4 digit"
            aria-label="PIN guru"
            className={cn("text-center font-heading text-2xl tracking-[0.5em]", pinError && "animate-shake border-red-500")}
            onKeyDown={(e) => {
              if (e.key === "Enter" && pin.length === 4) submit();
            }}
          />
          <Badge
            variant="outline"
            data-testid="guru-pin-hint"
            className="w-full justify-center border-amber-500/50 bg-amber-500/10 py-1.5 text-amber-700 dark:text-amber-400"
          >
            PIN demo juri: 1234
          </Badge>
        </div>
        <DialogFooter>
          <Button data-testid="pin-submit-btn" onClick={submit} disabled={pin.length < 4 || busy} className="w-full">
            {busy ? "Memeriksa PIN..." : "Buka Konsol Guru"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------- Verse form
interface VerseDraft {
  surah_name: string;
  verse_number: string;
  arabic_text: string;
  translation: string;
}

const EMPTY_VERSE: VerseDraft = { surah_name: "Al-Insyirah", verse_number: "1", arabic_text: "", translation: "" };

// -------------------------------------------------------------- Angel form
interface AngelDraft {
  name: string;
  duty: string;
}

const EMPTY_ANGEL: AngelDraft = { name: "", duty: "" };

// --------------------------------------------------------------------- Page
export default function ModeGuru() {
  const qc = useQueryClient();
  const authQ = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => apiGet<TeacherStatus>("/auth/me"),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const unlocked = authQ.data?.is_teacher === true;
  const [pinOpen, setPinOpen] = useState(true);

  // Server says the teacher session is gone (expired / logged out elsewhere) -> back to the lock screen.
  const fail = (msg: string) => (e: unknown) => {
    if (e instanceof ApiError && e.status === 401) {
      toast.error("Sesi guru berakhir. Masukkan PIN lagi.");
      setPinOpen(true);
      qc.setQueryData<TeacherStatus>(["auth", "me"], { is_teacher: false });
      return;
    }
    toast.error(msg);
  };

  const logout = useMutation({
    mutationFn: () => apiPost<TeacherStatus>("/auth/logout"),
    onSettled: () => {
      qc.setQueryData<TeacherStatus>(["auth", "me"], { is_teacher: false });
      setPinOpen(false);
      toast.success("Keluar dari Mode Guru.");
    },
  });

  const versesQ = useQuery({ queryKey: ["verses"], queryFn: () => apiGet<Verse[]>("/verses"), refetchOnWindowFocus: false });
  const angelsQ = useQuery({ queryKey: ["angels"], queryFn: () => apiGet<Angel[]>("/angels"), refetchOnWindowFocus: false });

  const verses = versesQ.data ?? [];
  const angels = angelsQ.data ?? [];

  // bank form state
  const [verseFormOpen, setVerseFormOpen] = useState(false);
  const [editingVerse, setEditingVerse] = useState<Verse | null>(null);
  const [verseDraft, setVerseDraft] = useState<VerseDraft>(EMPTY_VERSE);
  const [angelFormOpen, setAngelFormOpen] = useState(false);
  const [editingAngel, setEditingAngel] = useState<Angel | null>(null);
  const [angelDraft, setAngelDraft] = useState<AngelDraft>(EMPTY_ANGEL);
  const [confirmDel, setConfirmDel] = useState<ConfirmDelete | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // rekap state
  const [q, setQ] = useState("");
  const [modeFilter, setModeFilter] = useState("semua");
  const [editingScoreId, setEditingScoreId] = useState<string | null>(null);
  const [scoreDraft, setScoreDraft] = useState({ player_name: "", score: "" });

  const scoresQ = useQuery({
    queryKey: ["scores", "admin", q, modeFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (modeFilter !== "semua") params.set("mode", modeFilter);
      const qs = params.toString();
      return apiGet<Score[]>(`/scores${qs ? `?${qs}` : ""}`);
    },
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });
  const scores = scoresQ.data ?? [];

  const invalidateBank = () => {
    qc.invalidateQueries({ queryKey: ["verses"] });
    qc.invalidateQueries({ queryKey: ["angels"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
    qc.invalidateQueries({ queryKey: ["leaderboard"] });
  };

  const saveVerse = useMutation({
    mutationFn: (payload: { id?: string; surah_name: string; verse_number: number; arabic_text: string; translation: string }) =>
      payload.id
        ? apiPut<Verse>(`/verses/${payload.id}`, payload)
        : apiPost<Verse>("/verses", payload),
    onSuccess: (_v, payload) => {
      toast.success(payload.id ? "Ayat berhasil diperbarui!" : "Ayat baru berhasil ditambahkan!");
      setVerseFormOpen(false);
      invalidateBank();
    },
    onError: fail("Gagal menyimpan ayat. Periksa isian lalu coba lagi."),
  });

  const saveAngel = useMutation({
    mutationFn: (payload: { id?: string; name: string; duty: string }) =>
      payload.id ? apiPut<Angel>(`/angels/${payload.id}`, payload) : apiPost<Angel>("/angels", payload),
    onSuccess: (_a, payload) => {
      toast.success(payload.id ? "Kartu malaikat berhasil diperbarui!" : "Kartu malaikat baru ditambahkan!");
      setAngelFormOpen(false);
      invalidateBank();
    },
    onError: fail("Gagal menyimpan kartu malaikat."),
  });

  const deleteVerse = useMutation({
    mutationFn: (id: string) => apiDelete(`/verses/${id}`),
    onSuccess: () => {
      toast.success("Ayat berhasil dihapus.");
      setConfirmDel(null);
      invalidateBank();
    },
    onError: fail("Gagal menghapus ayat."),
  });

  const deleteAngel = useMutation({
    mutationFn: (id: string) => apiDelete(`/angels/${id}`),
    onSuccess: () => {
      toast.success("Kartu malaikat berhasil dihapus.");
      setConfirmDel(null);
      invalidateBank();
    },
    onError: fail("Gagal menghapus kartu malaikat."),
  });

  const deleteScore = useMutation({
    mutationFn: (id: string) => apiDelete(`/scores/${id}`),
    onSuccess: () => {
      toast.success("Rekap berhasil dihapus.");
      setConfirmDel(null);
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: fail("Gagal menghapus rekap."),
  });

  const resetBank = useMutation({
    mutationFn: () => apiPost<ResetResult>("/admin/reset"),
    onSuccess: (res) => {
      toast.success(res.message);
      setResetOpen(false);
      invalidateBank();
    },
    onError: fail("Gagal mereset data awal."),
  });

  const updateScore = useMutation({
    mutationFn: (payload: { id: string; player_name: string; score: number }) =>
      apiPut<Score>(`/scores/${payload.id}`, { player_name: payload.player_name, score: payload.score }),
    onSuccess: () => {
      toast.success("Rekap berhasil diperbarui!");
      setEditingScoreId(null);
      qc.invalidateQueries({ queryKey: ["scores"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: fail("Gagal memperbarui rekap."),
  });

  const openVerseForm = (v: Verse | null) => {
    setEditingVerse(v);
    setVerseDraft(
      v
        ? { surah_name: v.surah_name, verse_number: String(v.verse_number), arabic_text: v.arabic_text, translation: v.translation }
        : EMPTY_VERSE,
    );
    setVerseFormOpen(true);
  };

  const submitVerse = () => {
    const num = Number(verseDraft.verse_number);
    if (!verseDraft.surah_name.trim() || !verseDraft.arabic_text.trim() || !verseDraft.translation.trim() || !num || num < 1) {
      toast.error("Lengkapi semua isian (ayat & arti wajib diisi).");
      return;
    }
    saveVerse.mutate({
      id: editingVerse?.id,
      surah_name: verseDraft.surah_name.trim(),
      verse_number: num,
      arabic_text: verseDraft.arabic_text.trim(),
      translation: verseDraft.translation.trim(),
    });
  };

  const openAngelForm = (a: Angel | null) => {
    setEditingAngel(a);
    setAngelDraft(a ? { name: a.name, duty: a.duty } : EMPTY_ANGEL);
    setAngelFormOpen(true);
  };

  const submitAngel = () => {
    if (!angelDraft.name.trim() || !angelDraft.duty.trim()) {
      toast.error("Nama dan tugas malaikat wajib diisi.");
      return;
    }
    saveAngel.mutate({ id: editingAngel?.id, name: angelDraft.name.trim(), duty: angelDraft.duty.trim() });
  };

  const startScoreEdit = (s: Score) => {
    setEditingScoreId(s.id);
    setScoreDraft({ player_name: s.player_name, score: String(s.score) });
  };

  const submitScoreEdit = () => {
    if (!editingScoreId) return;
    const num = Number(scoreDraft.score);
    if (!scoreDraft.player_name.trim() || Number.isNaN(num) || num < 0) {
      toast.error("Nama tidak boleh kosong & skor harus angka ≥ 0.");
      return;
    }
    updateScore.mutate({ id: editingScoreId, player_name: scoreDraft.player_name.trim(), score: num });
  };

  const doDelete = () => {
    if (!confirmDel) return;
    if (confirmDel.kind === "verse") deleteVerse.mutate(confirmDel.id);
    if (confirmDel.kind === "angel") deleteAngel.mutate(confirmDel.id);
    if (confirmDel.kind === "score") deleteScore.mutate(confirmDel.id);
  };

  // ------------------------------------------------ Excel export (SheetJS)
  const exportExcel = () => {
    const hasData = scores.length || verses.length || angels.length;
    if (!hasData) {
      toast.error("Tidak ada data untuk diekspor.");
      return;
    }
    const rekapRows = scores.map((s, i) => ({
      No: i + 1,
      Tanggal: format(new Date(s.created_at), "yyyy-MM-dd HH:mm"),
      "Nama Siswa/Kelompok": s.player_name,
      "Mode Permainan": s.game_mode,
      Skor: s.score,
      "Akurasi (%)": s.accuracy,
      "Jawaban Benar": s.correct_count,
      "Total Ronde": s.total_rounds,
      Rincian: s.detail,
    }));
    const verseRows = verses.map((v, i) => ({
      No: i + 1,
      Surah: v.surah_name,
      "Ayat Ke-": v.verse_number,
      "Teks Arab": v.arabic_text,
      "Arti (ID)": v.translation,
      Topik: v.topic,
    }));
    const angelRows = angels.map((a, i) => ({
      No: i + 1,
      "Nama Malaikat": a.name,
      Tugas: a.duty,
    }));

    const wb = XLSX.utils.book_new();
    const wsRekap = XLSX.utils.json_to_sheet(
      rekapRows.length ? rekapRows : [{ Info: "Belum ada data rekap nilai" }],
    );
    wsRekap["!cols"] = [
      { wch: 5 }, { wch: 17 }, { wch: 32 }, { wch: 30 }, { wch: 8 },
      { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 38 },
    ];
    const wsVerses = XLSX.utils.json_to_sheet(
      verseRows.length ? verseRows : [{ Info: "Belum ada ayat" }],
    );
    wsVerses["!cols"] = [{ wch: 5 }, { wch: 14 }, { wch: 9 }, { wch: 60 }, { wch: 70 }, { wch: 14 }];
    const wsAngels = XLSX.utils.json_to_sheet(
      angelRows.length ? angelRows : [{ Info: "Belum ada kartu" }],
    );
    wsAngels["!cols"] = [{ wch: 5 }, { wch: 18 }, { wch: 80 }];

    XLSX.utils.book_append_sheet(wb, wsRekap, "Rekap Nilai");
    XLSX.utils.book_append_sheet(wb, wsVerses, "Bank Roda Ayat");
    XLSX.utils.book_append_sheet(wb, wsAngels, "Kartu Malaikat");
    XLSX.writeFile(wb, `KREASI-PAI-Rekap-${format(new Date(), "yyyyMMdd-HHmm")}.xlsx`);
    toast.success("File Excel (.xlsx) berhasil diunduh!");
  };

  const deleteLabel = (c: ConfirmDelete) =>
    c.kind === "verse" ? "Ayat" : c.kind === "angel" ? "Kartu Malaikat" : "Rekap Skor";

  if (!unlocked) {
    if (authQ.isLoading) {
      return (
        <div className="grid min-h-64 place-items-center text-sm text-slate-500" data-testid="guru-auth-loading">
          Memeriksa sesi guru...
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-lg px-4 pb-16 pt-10 text-center sm:px-6" data-testid="guru-locked-screen">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Lock className="size-8" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Mode Guru / Database
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Konsol ini terkunci. Masukkan PIN guru untuk mengelola bank soal dan rekap nilai.
        </p>
        <Button data-testid="open-pin-dialog-btn" onClick={() => setPinOpen(true)} className="mt-6 gap-2">
          <ShieldCheck className="size-4" />
          Masukkan PIN
        </Button>
        <PinDialog
          open={pinOpen}
          onOpenChange={setPinOpen}
          onUnlocked={() => {
            qc.setQueryData<TeacherStatus>(["auth", "me"], { is_teacher: true });
            setPinOpen(false);
            sound.correct();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <Badge variant="outline" className="rounded-full border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300">
            <ShieldCheck className="mr-1.5 size-3.5" />
            Konsol Terlindungi PIN
          </Badge>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Mode Guru / Database
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Kelola bank soal, evaluasi rekap nilai, dan unduh laporan Excel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          data-testid="export-excel-btn"
          onClick={exportExcel}
          className="gap-2 border-emerald-500/50 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
        >
          <FileSpreadsheet className="size-4" />
          Download Rekap Excel (.xlsx)
        </Button>
        <Button
          variant="ghost"
          data-testid="guru-logout-btn"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="gap-2 text-slate-600 dark:text-slate-300"
        >
          <LogOut className="size-4" />
          Keluar
        </Button>
        </div>
      </header>

      <Tabs defaultValue="bank">
        <TabsList>
          <TabsTrigger value="bank" data-testid="tab-bank-soal" className="gap-1.5">
            <Database className="size-4" />
            Kelola Bank Soal
          </TabsTrigger>
          <TabsTrigger value="rekap" data-testid="tab-rekap" className="gap-1.5">
            <ScrollText className="size-4" />
            Rekap Nilai & Evaluasi
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------------------------------ Tab 1 */}
        <TabsContent value="bank" className="space-y-8">
          <section
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            data-testid="bank-verses-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  <Disc3 className="size-5 text-emerald-600" />
                  Bank Soal Roda Ayat
                  <Badge variant="secondary" className="rounded-full" data-testid="verses-count-badge">
                    {verses.length} ayat
                  </Badge>
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Roda otomatis menyesuaikan — ubah ke surah atau topik mana pun.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" data-testid="reset-data-btn" onClick={() => setResetOpen(true)} className="gap-1.5 border-amber-500/50 text-amber-700 dark:text-amber-400">
                  <RotateCcw className="size-4" />
                  Reset ke Data Awal
                </Button>
                <Button size="sm" data-testid="add-verse-btn" onClick={() => openVerseForm(null)} className="gap-1.5">
                  <Plus className="size-4" />
                  Tambah Ayat
                </Button>
              </div>
            </div>
            <Table className="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">No.</TableHead>
                  <TableHead>Surah</TableHead>
                  <TableHead className="text-right">Ayat</TableHead>
                  <TableHead>Arti</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {versesQ.isLoading && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-slate-500">
                      Memuat ayat...
                    </TableCell>
                  </TableRow>
                )}
                {verses.map((v) => (
                  <TableRow key={v.id} data-testid={`verse-row-${v.id}`}>
                    <TableCell className="font-heading font-bold">{v.verse_number}</TableCell>
                    <TableCell>{v.surah_name}</TableCell>
                    <TableCell dir="rtl" className="max-w-[280px] text-right font-arabic text-2xl leading-relaxed">
                      {v.arabic_text}
                    </TableCell>
                    <TableCell className="max-w-[280px] text-sm text-slate-600 dark:text-slate-300">
                      {v.translation}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" data-testid={`edit-verse-${v.id}`} aria-label={`Edit ayat ${v.verse_number}`} onClick={() => openVerseForm(v)}>
                          <Pencil className="size-4 text-indigo-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`delete-verse-${v.id}`}
                          aria-label={`Hapus ayat ${v.verse_number}`}
                          onClick={() => setConfirmDel({ kind: "verse", id: v.id, label: `Ayat ${v.verse_number} — ${v.surah_name}` })}
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            data-testid="bank-angels-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  <ScrollText className="size-5 text-indigo-600" />
                  Bank Kartu Malaikat
                  <Badge variant="secondary" className="rounded-full" data-testid="angels-count-badge">
                    {angels.length} kartu
                  </Badge>
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Nama & tugas 10 malaikat untuk arena cocok kartu.
                </p>
              </div>
              <Button size="sm" data-testid="add-angel-btn" onClick={() => openAngelForm(null)} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700">
                <Plus className="size-4" />
                Tambah Kartu
              </Button>
            </div>
            <Table className="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Malaikat</TableHead>
                  <TableHead>Tugas</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {angelsQ.isLoading && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-sm text-slate-500">
                      Memuat kartu...
                    </TableCell>
                  </TableRow>
                )}
                {angels.map((a) => (
                  <TableRow key={a.id} data-testid={`angel-row-${a.id}`}>
                    <TableCell className="font-heading font-bold">{a.name}</TableCell>
                    <TableCell className="max-w-[520px] text-sm text-slate-600 dark:text-slate-300">{a.duty}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" data-testid={`edit-angel-${a.id}`} aria-label={`Edit kartu ${a.name}`} onClick={() => openAngelForm(a)}>
                          <Pencil className="size-4 text-indigo-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`delete-angel-${a.id}`}
                          aria-label={`Hapus kartu ${a.name}`}
                          onClick={() => setConfirmDel({ kind: "angel", id: a.id, label: `Kartu ${a.name}` })}
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </TabsContent>

        {/* ------------------------------------------------------ Tab 2 */}
        <TabsContent value="rekap">
          <section
            className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            data-testid="rekap-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-56 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  data-testid="search-scores-input"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari nama siswa / kelompok..."
                  className="pl-9"
                  aria-label="Cari rekap"
                />
              </div>
              <Select value={modeFilter} onValueChange={(v: string) => setModeFilter(v)}>
                <SelectTrigger data-testid="filter-mode-select" className="w-[230px]" aria-label="Filter mode permainan">
                  <SelectValue>{modeFilter === "semua" ? "Semua Mode" : modeFilter}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semua" data-testid="filter-mode-semua">
                    Semua Mode
                  </SelectItem>
                  {GAME_MODE_LIST.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button data-testid="export-excel-btn-rekap" onClick={exportExcel} className="gap-2">
                <Download className="size-4" />
                Download Rekap Excel (.xlsx)
              </Button>
            </div>

            <Table className="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead className="text-right">Skor</TableHead>
                  <TableHead className="text-right">Akurasi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scoresQ.isLoading && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      Memuat rekap...
                    </TableCell>
                  </TableRow>
                )}
                {!scoresQ.isLoading && scores.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400" data-testid="rekap-empty-state">
                      Belum ada data rekap. Mainkan salah satu game untuk mengisi rekap nilai!
                    </TableCell>
                  </TableRow>
                )}
                {scores.map((s) => {
                  const editing = editingScoreId === s.id;
                  return (
                    <TableRow key={s.id} data-testid={`score-row-${s.id}`}>
                      <TableCell className="whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {format(new Date(s.created_at), "dd MMM yyyy, HH:mm", { locale: localeId })}
                      </TableCell>
                      {editing ? (
                        <>
                          <TableCell>
                            <Input
                              data-testid="inline-score-name-input"
                              value={scoreDraft.player_name}
                              onChange={(e) => setScoreDraft((d) => ({ ...d, player_name: e.target.value }))}
                              maxLength={80}
                              className="w-44"
                              aria-label="Edit nama"
                            />
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">{s.game_mode}</TableCell>
                          <TableCell className="text-right">
                            <Input
                              data-testid="inline-score-value-input"
                              type="number"
                              min={0}
                              value={scoreDraft.score}
                              onChange={(e) => setScoreDraft((d) => ({ ...d, score: e.target.value }))}
                              className="w-24 text-right"
                              aria-label="Edit skor"
                            />
                          </TableCell>
                          <TableCell className="text-right">{s.accuracy.toFixed(0)}%</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" data-testid="save-row-btn" aria-label="Simpan perubahan" onClick={submitScoreEdit} disabled={updateScore.isPending}>
                                <Check className="size-4 text-emerald-600" />
                              </Button>
                              <Button variant="ghost" size="icon" data-testid="cancel-edit-btn" aria-label="Batal edit" onClick={() => setEditingScoreId(null)}>
                                <X className="size-4 text-slate-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="font-semibold text-slate-800 dark:text-slate-200">{s.player_name}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="max-w-56 truncate rounded-full">
                              {s.game_mode}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-heading font-extrabold text-emerald-600 dark:text-emerald-400">
                            {s.score}
                          </TableCell>
                          <TableCell className="text-right">{s.accuracy.toFixed(0)}%</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" data-testid={`edit-score-${s.id}`} aria-label={`Edit rekap ${s.player_name}`} onClick={() => startScoreEdit(s)}>
                                <Pencil className="size-4 text-indigo-500" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                data-testid={`delete-score-${s.id}`}
                                aria-label={`Hapus rekap ${s.player_name}`}
                                onClick={() => setConfirmDel({ kind: "score", id: s.id, label: `Rekap ${s.player_name}` })}
                              >
                                <Trash2 className="size-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
        </TabsContent>
      </Tabs>

      {/* ------------------------------------------------ Shared dialogs */}
      <Dialog open={verseFormOpen} onOpenChange={setVerseFormOpen}>
        <DialogContent className="sm:max-w-lg" data-testid="verse-form-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">{editingVerse ? "Edit Ayat" : "Tambah Ayat Baru"}</DialogTitle>
            <DialogDescription>
              Sesuaikan roda ayat dengan surah atau topik mana pun — teks Arab memakai tulisan Uthmani.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="verse-form-surah">Nama Surah</Label>
                <Input
                  id="verse-form-surah"
                  data-testid="verse-form-surah"
                  value={verseDraft.surah_name}
                  onChange={(e) => setVerseDraft((d) => ({ ...d, surah_name: e.target.value }))}
                  placeholder="Al-Insyirah"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="verse-form-number">Ayat Ke-</Label>
                <Input
                  id="verse-form-number"
                  data-testid="verse-form-number"
                  type="number"
                  min={1}
                  value={verseDraft.verse_number}
                  onChange={(e) => setVerseDraft((d) => ({ ...d, verse_number: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="verse-form-arabic">Teks Arab (Uthmani + harakat)</Label>
              <Textarea
                id="verse-form-arabic"
                data-testid="verse-form-arabic"
                dir="rtl"
                rows={2}
                value={verseDraft.arabic_text}
                onChange={(e) => setVerseDraft((d) => ({ ...d, arabic_text: e.target.value }))}
                className="font-arabic text-2xl leading-loose"
                placeholder="اَلَمْ نَشْرَحْ لَكَ..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="verse-form-translation">Arti (Bahasa Indonesia)</Label>
              <Textarea
                id="verse-form-translation"
                data-testid="verse-form-translation"
                rows={2}
                value={verseDraft.translation}
                onChange={(e) => setVerseDraft((d) => ({ ...d, translation: e.target.value }))}
                placeholder="Terjemahan ayat..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" data-testid="verse-form-cancel" onClick={() => setVerseFormOpen(false)}>
              Batal
            </Button>
            <Button data-testid="verse-form-submit" onClick={submitVerse} disabled={saveVerse.isPending}>
              {saveVerse.isPending ? "Menyimpan..." : "Simpan Ayat"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={angelFormOpen} onOpenChange={setAngelFormOpen}>
        <DialogContent className="sm:max-w-md" data-testid="angel-form-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">{editingAngel ? "Edit Kartu Malaikat" : "Tambah Kartu Malaikat"}</DialogTitle>
            <DialogDescription>Kartu nama & tugas dipakai di arena cocok kartu.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="angel-form-name">Nama Malaikat</Label>
              <Input
                id="angel-form-name"
                data-testid="angel-form-name"
                value={angelDraft.name}
                onChange={(e) => setAngelDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="Jibril"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="angel-form-duty">Tugas</Label>
              <Textarea
                id="angel-form-duty"
                data-testid="angel-form-duty"
                rows={3}
                value={angelDraft.duty}
                onChange={(e) => setAngelDraft((d) => ({ ...d, duty: e.target.value }))}
                placeholder="Menyampaikan wahyu..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" data-testid="angel-form-cancel" onClick={() => setAngelFormOpen(false)}>
              Batal
            </Button>
            <Button data-testid="angel-form-submit" onClick={submitAngel} disabled={saveAngel.isPending}>
              {saveAngel.isPending ? "Menyimpan..." : "Simpan Kartu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-sm" data-testid="reset-confirm-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">Reset ke Data Awal?</DialogTitle>
            <DialogDescription>
              Semua perubahan pada bank soal (ayat & kartu malaikat) dikembalikan ke data seed: 8 ayat
              Al-Insyirah + 10 kartu malaikat. Rekap nilai tidak terhapus.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" data-testid="reset-cancel-btn" onClick={() => setResetOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" data-testid="reset-confirm-btn" onClick={() => resetBank.mutate()} disabled={resetBank.isPending}>
              {resetBank.isPending ? "Mereset..." : "Ya, Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <DialogContent className="sm:max-w-sm" data-testid="confirm-delete-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">Hapus {confirmDel && deleteLabel(confirmDel)}?</DialogTitle>
            <DialogDescription>
              {confirmDel?.label} akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" data-testid="confirm-delete-cancel-btn" onClick={() => setConfirmDel(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              data-testid="confirm-delete-btn"
              onClick={doDelete}
              disabled={deleteVerse.isPending || deleteAngel.isPending || deleteScore.isPending}
            >
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
