"""Interactive learning puzzle routes."""

import json
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import ActivityLog, Document
from app.models.schemas import PuzzleRequest, PuzzleResponse
from app.rag.retriever import retriever
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/puzzles", tags=["Puzzles"])


@router.post("/generate", response_model=PuzzleResponse)
async def generate_puzzle(
    request: PuzzleRequest,
    db: Session = Depends(get_db),
) -> PuzzleResponse:
    """
    Generate interactive study puzzles from course materials:
    flashcards, match_following, or fill_blank.
    """
    # 1. Validate document exists
    doc = db.query(Document).filter(Document.id == request.document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{request.document_id}' not found.",
        )

    # 2. Retrieve document chunks
    chunks = retriever.get_document_chunks(doc_id=request.document_id)
    if not chunks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No indexed text found for this document. Cannot generate puzzles.",
        )

    combined_text = "\n\n".join(c["text"] for c in chunks if c.get("text"))
    if not combined_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document text is empty; cannot generate puzzles.",
        )

    # 3. Call Gemini service
    puzzle_data = gemini_service.generate_puzzles(
        text=combined_text,
        puzzle_type=request.puzzle_type,
    )

    # 4. Log activity
    log = ActivityLog(
        action="puzzle",
        document_id=doc.id,
        details=json.dumps({
            "puzzle_type": request.puzzle_type,
            "document_name": doc.original_name,
        }),
    )
    db.add(log)
    db.commit()

    return PuzzleResponse(
        document_id=doc.id,
        puzzle_type=request.puzzle_type,
        data=puzzle_data,
    )
