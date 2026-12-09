"""Teacher (Mode Guru) authorization — one privilege level, enforced server-side.

PIN login creates a random session token stored in Mongo (`teacher_sessions`, TTL-expired)
and set as an httpOnly cookie. `require_teacher` guards every content-changing route.
"""

import hmac
import os
import secrets
import time
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request

from lib.db import db

COOKIE_NAME = "kpai_teacher"
SESSION_HOURS = 8
MAX_FAILS = 5
LOCK_SECONDS = 60

# in-memory brute-force throttle per client ip (single uvicorn worker)
_fails: dict[str, tuple[int, float]] = {}


def teacher_pin() -> str:
    return os.environ.get("TEACHER_PIN", "1234")


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def check_lock(ip: str) -> None:
    count, until = _fails.get(ip, (0, 0.0))
    if count >= MAX_FAILS and time.time() < until:
        wait = int(until - time.time()) + 1
        raise HTTPException(status_code=429, detail=f"Terlalu banyak percobaan. Coba lagi dalam {wait} detik.")
    if count >= MAX_FAILS and time.time() >= until:
        _fails.pop(ip, None)


def register_fail(ip: str) -> None:
    count, _ = _fails.get(ip, (0, 0.0))
    count += 1
    _fails[ip] = (count, time.time() + LOCK_SECONDS)


def pin_matches(pin: str) -> bool:
    return hmac.compare_digest(pin.encode(), teacher_pin().encode())


async def create_session() -> tuple[str, datetime]:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)
    await db.teacher_sessions.insert_one({"token": token, "expires_at": expires})
    return token, expires


async def is_teacher(request: Request) -> bool:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return False
    doc = await db.teacher_sessions.find_one({"token": token})
    if not doc:
        return False
    exp = doc["expires_at"]
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    return exp > datetime.now(timezone.utc)


async def require_teacher(request: Request) -> None:
    """FastAPI dependency: deny (401) unless the caller holds a valid teacher session."""
    if not await is_teacher(request):
        raise HTTPException(status_code=401, detail="Hanya guru yang boleh melakukan ini. Masuk dengan PIN.")


async def end_session(token: str | None) -> None:
    if token:
        await db.teacher_sessions.delete_one({"token": token})
