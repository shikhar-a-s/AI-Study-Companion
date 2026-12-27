"""Document management and PDF ingestion routes."""

import json
import logging
import os
import uuid
from pathlib import Path
from typing import List
import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database.database import get_db
from app.models.db_models import ActivityLog, Document
from app.models.schemas import DocumentListResponse, DocumentResponse
from app.rag.embeddings import embedding_service
from app.rag.retriever import retriever
from app.services.document_processor import document_processor

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {".pdf"}


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    """
    Upload and process a course PDF document.
    Validates PDF format and size, extracts text, chunks content, generates embeddings,
    and indexes chunks in ChromaDB for summarization.
    """
    ext = Path(file.filename or "").suffix.lower()
    if not file.filename or ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only PDF (.pdf) files are supported.",
        )

    # Generate document ID and sanitized filename
    doc_id = str(uuid.uuid4())
    safe_name = Path(file.filename).name.replace(" ", "_")
    stored_filename = f"{doc_id}_{safe_name}"

    upload_folder = Path(settings.UPLOAD_DIR)
    upload_folder.mkdir(parents=True, exist_ok=True)
    destination_path = upload_folder / stored_filename

    # Read and validate size
    try:
        content = await file.read()
        file_size = len(content)

        if file_size > settings.max_file_size_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_MB}MB.",
            )

        if file_size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )

        # Write to disk
        async with aiofiles.open(destination_path, "wb") as f:
            await f.write(content)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to save uploaded file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save file to disk: {str(e)}",
        )

    # Create initial DB record
    doc_record = Document(
        id=doc_id,
        filename=stored_filename,
        original_name=file.filename,
        file_path=str(destination_path),
        page_count=0,
        chunk_count=0,
        status="processing",
        file_size=file_size,
    )
    db.add(doc_record)
    db.commit()
    db.refresh(doc_record)

    # Process document and index chunks
    try:
        processed = document_processor.process_document(
            file_path=str(destination_path),
            doc_id=doc_id,
            filename=file.filename,
        )

        chunks = processed["chunks"]
        page_count = processed["page_count"]

        if chunks:
            # Generate vector embeddings
            texts_to_embed = [c["text"] for c in chunks]
            embeddings = embedding_service.embed_texts(texts_to_embed)

            # Store in ChromaDB
            retriever.add_chunks(chunks=chunks, embeddings=embeddings)

        doc_record.page_count = page_count
        doc_record.chunk_count = len(chunks)
        doc_record.status = "ready"
        db.commit()
        db.refresh(doc_record)

        # Log activity
        log = ActivityLog(
            action="upload",
            document_id=doc_id,
            details=json.dumps({
                "filename": file.filename,
                "pages": page_count,
                "chunks": len(chunks),
                "is_scanned": processed.get("is_scanned", False),
            }),
        )
        db.add(log)
        db.commit()

        return DocumentResponse.model_validate(doc_record)

    except Exception as e:
        logger.error(f"Error processing PDF document {doc_id}: {e}")
        doc_record.status = "error"
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document uploaded but failed during text extraction or indexing: {str(e)}",
        )


@router.get("/", response_model=DocumentListResponse)
async def list_documents(
    db: Session = Depends(get_db),
) -> DocumentListResponse:
    """Retrieve all uploaded documents ordered by creation date."""
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return DocumentListResponse(
        documents=[DocumentResponse.model_validate(d) for d in docs],
        total=len(docs),
    )


@router.get("/{doc_id}", response_model=DocumentResponse)
async def get_document(
    doc_id: str,
    db: Session = Depends(get_db),
) -> DocumentResponse:
    """Retrieve single document metadata by ID."""
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{doc_id}' not found.",
        )
    return DocumentResponse.model_validate(doc)


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
) -> dict:
    """Delete a document, its vector index, and its disk file."""
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{doc_id}' not found.",
        )

    # Remove from ChromaDB
    try:
        retriever.delete_document(doc_id)
    except Exception as e:
        logger.warning(f"Failed to remove chunks from ChromaDB for {doc_id}: {e}")

    # Remove file from disk
    if doc.file_path and os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except OSError as e:
            logger.warning(f"Could not delete physical file at {doc.file_path}: {e}")

    # Remove DB record
    db.delete(doc)

    # Activity log
    log = ActivityLog(
        action="delete",
        document_id=doc_id,
        details=json.dumps({"filename": doc.original_name}),
    )
    db.add(log)
    db.commit()

    return {"message": "Document deleted successfully", "id": doc_id}
