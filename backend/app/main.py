from fastapi import FastAPI

from app.config import get_settings
from app.routers import batting, health

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="KBO 야구 선수 기록 조회 및 분석 API",
    version="0.1.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.include_router(health.router)
app.include_router(batting.router)