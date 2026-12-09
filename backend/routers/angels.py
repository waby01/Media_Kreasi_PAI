"""CRUD for the angel (Malaikat) name/duty card bank."""

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from lib.auth import require_teacher
from lib.db import db
from models.game import Angel, AngelCreate, AngelUpdate
from routers.verses import normalize_doc

router = APIRouter()


@router.get("/angels", response_model=list[Angel])
async def list_angels():
    docs = await db.angels.find().sort("name", 1).to_list(1000)
    return [Angel(**normalize_doc(d)) for d in docs]


@router.post("/angels", response_model=Angel, status_code=201, dependencies=[Depends(require_teacher)])
async def create_angel(input: AngelCreate):
    angel = Angel(**input.model_dump())
    await db.angels.insert_one(angel.model_dump())
    return angel


@router.put("/angels/{angel_id}", response_model=Angel, dependencies=[Depends(require_teacher)])
async def update_angel(angel_id: str, input: AngelUpdate):
    updates = {k: v for k, v in input.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(status_code=422, detail="Tidak ada data yang diubah")
    doc = await db.angels.find_one_and_update(
        {"id": angel_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Kartu malaikat tidak ditemukan")
    return Angel(**normalize_doc(doc))


@router.delete("/angels/{angel_id}", dependencies=[Depends(require_teacher)])
async def delete_angel(angel_id: str):
    result = await db.angels.delete_one({"id": angel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Kartu malaikat tidak ditemukan")
    return {"message": "Kartu malaikat berhasil dihapus"}
