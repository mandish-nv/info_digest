from fastapi import APIRouter

from app.api.v1.endpoints import summarize

api_router = APIRouter()
api_router.include_router(summarize.router)
