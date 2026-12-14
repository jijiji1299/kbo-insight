from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import batting, health, pitching, team_compare

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="KBO 야구 선수 기록 조회 및 분석 API",
    version="0.1.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(batting.router)
app.include_router(pitching.router)
app.include_router(team_compare.router)