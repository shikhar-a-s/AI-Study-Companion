"""Main FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database.database import init_db
from app.routes import chat, documents, summaries

# Configure structured application logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("app.main")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """
    Application lifespan manager.
    Initializes storage directories and database tables upon startup.
    """
    logger.info("Initializing AI Course Learning Assistant backend...")

    # Ensure upload and vector storage directories exist
    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)
    logger.info(f"Upload directory verified at: {upload_path.resolve()}")

    chroma_path = Path(settings.CHROMA_DB_PATH)
    chroma_path.mkdir(parents=True, exist_ok=True)
    logger.info(f"ChromaDB directory verified at: {chroma_path.resolve()}")

    # Initialize SQLite database schema
    try:
        init_db()
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        raise

    logger.info("Application startup completed successfully.")
    yield
    logger.info("Shutting down AI Course Learning Assistant backend.")


app = FastAPI(
    title="AI Study Companion API",
    description="Backend API for AI-powered PDF Q&A and quick summarization.",
    version="1.0.0",
    lifespan=lifespan,
)

# ----------------------------------------------------------------------------
# CORS Middleware
# ----------------------------------------------------------------------------
origins = settings.CORS_ORIGINS if settings.CORS_ORIGINS else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------------------------------------------------------
# Exception Handlers
# ----------------------------------------------------------------------------
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    """Handle request validation errors with clear structured details."""
    logger.warning(f"Validation error on {request.method} {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Validation Error",
            "details": exc.errors(),
            "path": request.url.path,
        },
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(
    request: Request,
    exc: HTTPException,
) -> JSONResponse:
    """Handle standard HTTP exceptions."""
    logger.warning(f"HTTP {exc.status_code} on {request.method} {request.url.path}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "status_code": exc.status_code,
            "path": request.url.path,
        },
    )


@app.exception_handler(Exception)
async def general_exception_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    """Handle unhandled server exceptions safely."""
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": str(exc),
            "path": request.url.path,
        },
    )


# ----------------------------------------------------------------------------
# Root & Health Endpoints
# ----------------------------------------------------------------------------
@app.get("/", tags=["Root"])
async def root() -> dict:
    """Root endpoint welcoming users and directing to documentation."""
    return {
        "message": "AI Course Learning Assistant API is running!",
        "version": "1.0.0",
        "docs_url": "/docs",
        "health_check": "/api/health",
    }


@app.get("/api/health", tags=["Health"])
async def health_check() -> dict:
    """Service health check endpoint."""
    return {"status": "ok", "version": "1.0.0"}


# ----------------------------------------------------------------------------
# Routers (PDF Ingestion & AI Summarization)
# ----------------------------------------------------------------------------
app.include_router(documents.router, prefix="/api")
app.include_router(summaries.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
