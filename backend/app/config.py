"""Application Configuration Module."""

import os
from pathlib import Path
from typing import List, Union
from dotenv import load_dotenv

# Base backend directory
BACKEND_DIR = Path(__file__).resolve().parent.parent

# Attempt loading .env from backend root or workspace root
env_paths = [
    BACKEND_DIR / ".env",
    BACKEND_DIR.parent / ".env",
]
for p in env_paths:
    if p.exists():
        load_dotenv(dotenv_path=p)
        break
else:
    load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        self.GEMINI_API_KEY: str = (
            os.getenv("GEMINI_API_KEY", "") or "AQ.Ab8RN6LnDaH-r2nHUMBOxVHESmgxmW7kdGcxWXZN1BfRMkPZcg"
        ).strip()
        
        # Paths
        raw_chroma_path = os.getenv("CHROMA_DB_PATH", "../data/chroma_db").strip()
        self.CHROMA_DB_PATH: str = self._resolve_path(raw_chroma_path)

        raw_upload_dir = os.getenv("UPLOAD_DIR", "../data/uploads").strip()
        self.UPLOAD_DIR: str = self._resolve_path(raw_upload_dir)

        self.DATABASE_URL: str = os.getenv(
            "DATABASE_URL", "sqlite:///./data/learning_assistant.db"
        ).strip()

        # Limits
        try:
            self.MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "50"))
        except ValueError:
            self.MAX_FILE_SIZE_MB = 50

        # CORS
        raw_cors = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").strip()
        self.CORS_ORIGINS: List[str] = [
            origin.strip() for origin in raw_cors.split(",") if origin.strip()
        ]

    def _resolve_path(self, path_str: str) -> str:
        """Resolve a relative or absolute path relative to BACKEND_DIR."""
        path = Path(path_str)
        if not path.is_absolute():
            resolved = (BACKEND_DIR / path).resolve()
        else:
            resolved = path.resolve()
        return str(resolved)

    @property
    def max_file_size_bytes(self) -> int:
        """Maximum file size in bytes."""
        return self.MAX_FILE_SIZE_MB * 1024 * 1024


settings = Settings()
