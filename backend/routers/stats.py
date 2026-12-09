"""Live dashboard statistics for the home Bento grid."""

from fastapi import APIRouter

from lib.db import db
from models.game import Stats

router = APIRouter()


@router.get("/stats", response_model=Stats)
async def get_stats():
    total_verses = await db.verses.count_documents({})
    total_angels = await db.angels.count_documents({})
    total_sesi = await db.scores.count_documents({})

    rata_rata = 0.0
    if total_sesi:
        rows = await db.scores.aggregate(
            [{"$group": {"_id": None, "avg": {"$avg": "$score"}}}]
        ).to_list(1)
        if rows and rows[0].get("avg") is not None:
            rata_rata = round(float(rows[0]["avg"]), 1)

    return Stats(
        total_materi=total_verses + total_angels,
        total_sesi=total_sesi,
        rata_rata_skor=rata_rata,
    )
