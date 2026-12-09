from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from lib.db import db, ensure_indexes
from lib.seed_data import seed_if_empty
from routers.verses import router as verses_router
from routers.angels import router as angels_router
from routers.scores import router as scores_router
from routers.stats import router as stats_router
from routers.admin import router as admin_router
from routers.auth import router as auth_router
from routers.leaderboard import router as leaderboard_router

app = FastAPI()

_initialized = False

@app.middleware("http")
async def init_db_once(request, call_next):
    global _initialized
    if not _initialized:
        try:
            await ensure_indexes()
            await seed_if_empty()
            _initialized = True
        except Exception as e:
            logging.error("DB init error: %s", e)
    return await call_next(request)

api_router = APIRouter(prefix="/api")

@api_router.get("/")
async def root():
    return {"message": "KREASI PAI — Interactive Islamic Learning Hub", "status": "ok"}

api_router.include_router(verses_router)
api_router.include_router(angels_router)
api_router.include_router(scores_router)
api_router.include_router(stats_router)
api_router.include_router(admin_router)
api_router.include_router(auth_router)
api_router.include_router(leaderboard_router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)