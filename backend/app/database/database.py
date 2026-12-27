"""Database connection and session management."""

import os
from pathlib import Path
from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app.config import settings

# If using SQLite, ensure directory exists
db_url = settings.DATABASE_URL
if db_url.startswith("sqlite"):
    # Strip sqlite:/// prefix
    sqlite_path_str = db_url.replace("sqlite:///", "", 1)
    if sqlite_path_str.startswith("./"):
        sqlite_path_str = sqlite_path_str[2:]
    sqlite_file = Path(sqlite_path_str)
    if not sqlite_file.is_absolute():
        from app.config import BACKEND_DIR
        sqlite_file = (BACKEND_DIR / sqlite_file).resolve()
        db_url = f"sqlite:///{sqlite_file.as_posix()}"
    
    sqlite_file.parent.mkdir(parents=True, exist_ok=True)
    connect_args = {"check_same_thread": False}
else:
    connect_args = {}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """Dependency that provides an active SQLAlchemy database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Initialize database tables."""
    # Import db_models to ensure all tables are registered with Base.metadata
    from app.models import db_models  # noqa: F401
    Base.metadata.create_all(bind=engine)
