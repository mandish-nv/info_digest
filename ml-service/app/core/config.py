"""Application settings, loaded from environment variables / .env."""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # ml-service/


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    app_name: str = "InfoDigest ML Service"
    api_v1_prefix: str = "/api/v1"
    host: str = "0.0.0.0"
    port: int = 8000

    # Comma-separated list of allowed origins (the Express backend calls server-to-server).
    cors_origins: str = "http://localhost:5000,http://localhost:5173"

    model_path: Path = BASE_DIR / "models" / "longt5_best_model"
    device: str = "cpu"
    max_input_tokens: int = 4096

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
