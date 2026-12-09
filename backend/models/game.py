"""Pydantic v2 models for KREASI PAI. Every model here has a hand-written TS mirror in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, Field


def utcnow() -> datetime:
    """Aware UTC now — stored aware, serialized with offset, parsed cleanly by JS."""
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------- Roda Ayat
class Verse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    surah_name: str = "Al-Insyirah"
    verse_number: int
    arabic_text: str
    translation: str
    topic: str = "Roda Ayat"
    created_at: datetime = Field(default_factory=utcnow)


class VerseCreate(BaseModel):
    surah_name: str = "Al-Insyirah"
    verse_number: int = Field(ge=1, le=999)
    arabic_text: str = Field(min_length=1)
    translation: str = Field(min_length=1)
    topic: str = "Roda Ayat"


class VerseUpdate(BaseModel):
    surah_name: str | None = None
    verse_number: int | None = Field(default=None, ge=1, le=999)
    arabic_text: str | None = Field(default=None, min_length=1)
    translation: str | None = Field(default=None, min_length=1)
    topic: str | None = None


# ------------------------------------------------------------- Malaikat
class Angel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    duty: str
    created_at: datetime = Field(default_factory=utcnow)


class AngelCreate(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    duty: str = Field(min_length=1, max_length=300)


class AngelUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=60)
    duty: str | None = Field(default=None, min_length=1, max_length=300)


# ------------------------------------------------------------------ Skor
class Score(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_name: str
    game_mode: str
    score: int = 0
    accuracy: float = 0.0
    correct_count: int = 0
    total_rounds: int = 0
    detail: str = ""
    created_at: datetime = Field(default_factory=utcnow)


class ScoreCreate(BaseModel):
    player_name: str = Field(min_length=1, max_length=80)
    game_mode: str = Field(min_length=1, max_length=60)
    score: int = Field(default=0, ge=0)
    accuracy: float = Field(default=0, ge=0, le=100)
    correct_count: int = Field(default=0, ge=0)
    total_rounds: int = Field(default=0, ge=0)
    detail: str = Field(default="", max_length=300)


class ScoreUpdate(BaseModel):
    player_name: str | None = Field(default=None, min_length=1, max_length=80)
    game_mode: str | None = Field(default=None, min_length=1, max_length=60)
    score: int | None = Field(default=None, ge=0)
    accuracy: float | None = Field(default=None, ge=0, le=100)


# ----------------------------------------------------------------- Stats
class Stats(BaseModel):
    total_materi: int
    total_sesi: int
    rata_rata_skor: float


class ResetResult(BaseModel):
    verses: int
    angels: int
    message: str


# ------------------------------------------------------------ Teacher auth
class PinLogin(BaseModel):
    pin: str = Field(min_length=1, max_length=12)


class TeacherStatus(BaseModel):
    is_teacher: bool


# ------------------------------------------------------------- Leaderboard
class LeaderboardEntry(BaseModel):
    id: str
    player_name: str
    score: int
    accuracy: float
    created_at: datetime


class LeaderboardGroup(BaseModel):
    game_mode: str
    entries: list[LeaderboardEntry]
