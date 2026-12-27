"""Document summarization routes."""

import json
import logging
import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import ActivityLog, Document
from app.models.schemas import SummaryRequest, SummaryResponse
from app.rag.retriever import retriever
from app.services.document_processor import document_processor
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/summaries", tags=["Summaries"])


@router.post("/generate", response_model=SummaryResponse)
async def generate_document_summary(
    request: SummaryRequest,
    db: Session = Depends(get_db),
) -> SummaryResponse:
    """
    Generate an AI summary of a course document.
    Retrieves all indexed chunks for the document, concatenates content,
    and prompts Gemini based on the selected summary type.
    """
    # 1. Verify document existence
    doc = db.query(Document).filter(Document.id == request.document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{request.document_id}' not found.",
        )

    # 2. Retrieve indexed chunks from ChromaDB, or extract directly from PDF file
    chunks = retriever.get_document_chunks(doc_id=request.document_id)
    text_content = ""
    if chunks:
        text_content = "\n\n".join(c["text"] for c in chunks if c.get("text"))

    if not text_content.strip() and doc.file_path and os.path.exists(doc.file_path):
        try:
            extracted = document_processor.extract_pdf(doc.file_path)
            text_content = "\n\n".join(p["text"] for p in extracted.get("pages", []) if p.get("text"))
        except Exception as e:
            logger.error(f"Fallback extraction failed for document {doc.id}: {e}")

    if not text_content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "No extractable text content found for this PDF document. "
                "The PDF may be scanned or empty."
            ),
        )

    # 4. Generate summary with Gemini
    summary_result = gemini_service.generate_summary(
        text=text_content,
        summary_type=request.summary_type,
    )

    # 5. Log activity
    log = ActivityLog(
        action="summary",
        document_id=doc.id,
        details=json.dumps({
            "document_name": doc.original_name,
            "summary_type": request.summary_type,
            "characters_processed": min(len(text_content), 25000),
        }),
    )
    db.add(log)
    db.commit()

    return SummaryResponse(
        document_id=doc.id,
        document_name=doc.original_name,
        summary_type=request.summary_type,
        summary=summary_result,
    )
