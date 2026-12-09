// Hand-written mirrors of the Pydantic models in backend/models/game.py — keep in sync in the same edit.

export interface Verse {
  id: string;
  surah_name: string;
  verse_number: number;
  arabic_text: string;
  translation: string;
  topic: string;
  created_at: string;
}

export interface Angel {
  id: string;
  name: string;
  duty: string;
  created_at: string;
}

export interface Score {
  id: string;
  player_name: string;
  game_mode: string;
  score: number;
  accuracy: number;
  correct_count: number;
  total_rounds: number;
  detail: string;
  created_at: string;
}

export interface Stats {
  total_materi: number;
  total_sesi: number;
  rata_rata_skor: number;
}

export interface ResetResult {
  verses: number;
  angels: number;
  message: string;
}

export interface TeacherStatus {
  is_teacher: boolean;
}

export interface LeaderboardEntry {
  id: string;
  player_name: string;
  score: number;
  accuracy: number;
  created_at: string;
}

export interface LeaderboardGroup {
  game_mode: string;
  entries: LeaderboardEntry[];
}

export const GAME_MODES = {
  rodaTebak: "Roda Ayat — Tebak Ayat",
  rodaSusun: "Roda Ayat — Susun Urutan",
  malaikatSolo: "Malaikat — Cocok Kartu",
  malaikatKelompok: "Malaikat — Kelompok 3 Siswa",
} as const;

export const GAME_MODE_LIST: string[] = Object.values(GAME_MODES);

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
