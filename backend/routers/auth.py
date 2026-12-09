"""Teacher PIN login/logout + session probe (all under /api/auth)."""

from fastapi import APIRouter, HTTPException, Request, Response

from lib.auth import (
    COOKIE_NAME,
    SESSION_HOURS,
    check_lock,
    client_ip,
    create_session,
    end_session,
    is_teacher,
    pin_matches,
    register_fail,
)
from models.game import PinLogin, TeacherStatus

router = APIRouter(prefix="/auth")


@router.post("/pin-login", response_model=TeacherStatus)
async def pin_login(input: PinLogin, request: Request, response: Response):
    ip = client_ip(request)
    check_lock(ip)
    if not pin_matches(input.pin):
        register_fail(ip)
        raise HTTPException(status_code=401, detail="PIN salah! Coba lagi.")
    token, _ = await create_session()
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=SESSION_HOURS * 3600,
        path="/",
    )
    return TeacherStatus(is_teacher=True)


@router.get("/me", response_model=TeacherStatus)
async def me(request: Request):
    return TeacherStatus(is_teacher=await is_teacher(request))


@router.post("/logout", response_model=TeacherStatus)
async def logout(request: Request, response: Response):
    await end_session(request.cookies.get(COOKIE_NAME))
    response.delete_cookie(COOKIE_NAME, path="/")
    return TeacherStatus(is_teacher=False)
