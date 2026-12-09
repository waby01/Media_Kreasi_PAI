"""CRUD for the Roda Ayat verse bank (Surah Al-Insyirah by default, teacher-adaptable)."""

import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ASCENDING, ReturnDocument

from lib.auth import require_teacher
from lib.db import db
from models.game import Verse, VerseCreate, VerseUpdate

router = APIRouter()


def normalize_doc(doc: dict) -> dict:
    """Motor hands back naive datetimes — re-anchor them to UTC before Pydantic serializes."""
    created = doc.get("created_at")
    if isinstance(created, datetime):
        doc["created_at"] = created.replace(tzinfo=timezone.utc)
    return doc


@router.get("/verses", response_model=list[Verse])
async def list_verses():
    docs = await db.verses.find().sort("verse_number", ASCENDING).to_list(1000)
    return [Verse(**normalize_doc(d)) for d in docs]


@router.post("/verses", response_model=Verse, status_code=201, dependencies=[Depends(require_teacher)])
async def create_verse(input: VerseCreate):
    verse = Verse(**input.model_dump())
    await db.verses.insert_one(verse.model_dump())
    return verse


@router.put("/verses/{verse_id}", response_model=Verse, dependencies=[Depends(require_teacher)])
async def update_verse(verse_id: str, input: VerseUpdate):
    updates = {k: v for k, v in input.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(status_code=422, detail="Tidak ada data yang diubah")
    doc = await db.verses.find_one_and_update(
        {"id": verse_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Ayat tidak ditemukan")
    return Verse(**normalize_doc(doc))


@router.delete("/verses/{verse_id}", dependencies=[Depends(require_teacher)])
async def delete_verse(verse_id: str):
    result = await db.verses.delete_one({"id": verse_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ayat tidak ditemukan")
    return {"message": "Ayat berhasil dihapus"}
