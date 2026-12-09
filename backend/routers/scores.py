"""Score records (Rekap Nilai): saved from every game mode, editable by the teacher."""

import re

from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo import DESCENDING, ReturnDocument

from lib.auth import require_teacher
from lib.db import db
from models.game import Score, ScoreCreate, ScoreUpdate
from routers.verses import normalize_doc

router = APIRouter()


@router.get("/scores", response_model=list[Score])
async def list_scores(
    q: str | None = Query(default=None, description="Cari nama siswa/kelompok"),
    mode: str | None = Query(default=None, description="Filter mode permainan"),
):
    query: dict = {}
    if q:
        query["player_name"] = {"$regex": re.escape(q), "$options": "i"}
    if mode:
        query["game_mode"] = mode
    docs = await db.scores.find(query).sort("created_at", DESCENDING).to_list(500)
    return [Score(**normalize_doc(d)) for d in docs]


@router.post("/scores", response_model=Score, status_code=201)
async def create_score(input: ScoreCreate):
    score = Score(**input.model_dump())
    await db.scores.insert_one(score.model_dump())
    return score


@router.put("/scores/{score_id}", response_model=Score, dependencies=[Depends(require_teacher)])
async def update_score(score_id: str, input: ScoreUpdate):
    updates = {k: v for k, v in input.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(status_code=422, detail="Tidak ada data yang diubah")
    doc = await db.scores.find_one_and_update(
        {"id": score_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Rekap tidak ditemukan")
    return Score(**normalize_doc(doc))


@router.delete("/scores/{score_id}", dependencies=[Depends(require_teacher)])
async def delete_score(score_id: str):
    result = await db.scores.delete_one({"id": score_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rekap tidak ditemukan")
    return {"message": "Rekap berhasil dihapus"}
