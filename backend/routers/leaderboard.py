"""Papan Juara Kelas — top scores per game mode for the home dashboard."""

from fastapi import APIRouter, Query

from lib.db import db
from models.game import LeaderboardEntry, LeaderboardGroup
from routers.verses import normalize_doc

router = APIRouter()

MODES = [
    "Roda Ayat — Tebak Ayat",
    "Roda Ayat — Susun Urutan",
    "Malaikat — Cocok Kartu",
    "Malaikat — Kelompok 3 Siswa",
]


@router.get("/leaderboard", response_model=list[LeaderboardGroup])
async def leaderboard(limit: int = Query(default=5, ge=1, le=20)):
    groups: list[LeaderboardGroup] = []
    for mode in MODES:
        docs = (
            await db.scores.find({"game_mode": mode})
            .sort([("score", -1), ("accuracy", -1), ("created_at", 1)])
            .to_list(limit)
        )
        groups.append(
            LeaderboardGroup(
                game_mode=mode,
                entries=[
                    LeaderboardEntry(
                        id=d["id"],
                        player_name=d["player_name"],
                        score=d["score"],
                        accuracy=d.get("accuracy", 0),
                        created_at=normalize_doc(d)["created_at"],
                    )
                    for d in docs
                ],
            )
        )
    return groups
