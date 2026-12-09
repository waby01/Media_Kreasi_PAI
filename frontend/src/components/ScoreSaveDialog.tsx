import { useEffect, useState } from "react";
import { Send, Trophy } from "lucide-react";
import { toast } from "sonner";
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

interface ScoreSaveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  summary: string;
  saving?: boolean;
  onSave: (name: string) => void;
}

/** Shared "save your score" dialog used by every game mode. */
export default function ScoreSaveDialog({
  open,
  onOpenChange,
  title,
  summary,
  saving = false,
  onSave,
}: ScoreSaveDialogProps) {
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) setName("");
  }, [open]);

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Tulis dulu namamu ya!");
      return;
    }
    onSave(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="save-score-dialog" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <Trophy className="size-5 text-amber-500" />
            {title}
          </DialogTitle>
          <DialogDescription>{summary}</DialogDescription>
        </DialogHeader>
        <Input
          data-testid="save-score-name-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama siswa / kelompok"
          maxLength={80}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" data-testid="save-score-skip-btn" onClick={() => onOpenChange(false)}>
            Lewati
          </Button>
          <Button data-testid="save-score-submit-btn" onClick={submit} disabled={saving} className="gap-2">
            <Send className="size-4" />
            {saving ? "Menyimpan..." : "Simpan Skor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
