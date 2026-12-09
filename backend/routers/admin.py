"""Admin actions for the teacher console: restore the original content bank."""

from fastapi import APIRouter, Depends

from lib.auth import require_teacher
from lib.db import db
from lib.seed_data import reset_bank_data
from models.game import ResetResult

router = APIRouter()


@router.post("/admin/reset", response_model=ResetResult, dependencies=[Depends(require_teacher)])
async def reset_bank():
    counts = await reset_bank_data(db)
    return ResetResult(
        verses=counts["verses"],
        angels=counts["angels"],
        message="Bank soal berhasil dikembalikan ke data awal",
    )
