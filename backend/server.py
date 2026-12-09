import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes
from lib.seed_data import seed_if_empty
from routers.verses import router as verses_router
from routers.angels import router as angels_router
from routers.scores import router as scores_router
from routers.stats import router as stats_router
from routers.admin import router as admin_router
from routers.auth import router as auth_router
from routers.leaderboard import router as leaderboard_router


# Startup runs before the yield, shutdown after it. Add your own setup/teardown here.
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())  # background: a big index build must not block boot
    app.state.seed_task = asyncio.create_task(seed_if_empty())  # auto-seed content banks when empty
    yield
    for task in (app.state.index_task, app.state.seed_task):
        task.cancel()  # stop a build still running before its client closes
        with suppress(asyncio.CancelledError):
            await task
    client.close()


# Create the main app without a prefix
app = FastAPI(lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"message": "KREASI PAI — Interactive Islamic Learning Hub", "status": "ok"}


# Mount the resource routers (all under /api)
api_router.include_router(verses_router)
api_router.include_router(angels_router)
api_router.include_router(scores_router)
api_router.include_router(stats_router)
api_router.include_router(admin_router)
api_router.include_router(auth_router)
api_router.include_router(leaderboard_router)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
logger.info("KREASI PAI backend ready — db=%s", db.name)
