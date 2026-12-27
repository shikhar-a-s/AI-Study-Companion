"""Chat and RAG QA routes."""

import json
import logging
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import ActivityLog, ChatMessage
from app.models.schemas import (
    ChatHistoryResponse,
    ChatMessageResponse,
    ChatRequest,
    ChatResponse,
    Source,
)
from app.rag.embeddings import embedding_service
from app.rag.retriever import retriever
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("", response_model=ChatResponse)
@router.post("/", response_model=ChatResponse)
async def ask_question(
    request: ChatRequest,
    db: Session = Depends(get_db),
) -> ChatResponse:
    """
    RAG-powered question answering.
    Embeds the user query, searches ChromaDB for relevant course material chunks,
    generates a grounded answer with citations using Gemini, and saves conversation turns.
    """
    query = request.query_text
    if not query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty.",
        )

    session_id = request.session_id or str(uuid.uuid4())

    # 1. Embed query and search ChromaDB
    try:
        query_embedding = embedding_service.embed_query(query)
        chunks = retriever.search(
            query_embedding=query_embedding,
            n_results=5,
            doc_ids=request.document_ids,
        )
    except Exception as e:
        logger.error(f"Error during vector retrieval: {e}")
        chunks = []

    # 2. Fetch recent conversation history
    past_messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .limit(10)
        .all()
    )
    history = [{"role": msg.role, "content": msg.content} for msg in past_messages]

    # 3. Generate answer using Gemini service
    rag_result = gemini_service.generate_rag_answer(
        question=query,
        context_chunks=chunks,
        chat_history=history,
    )

    answer_text = rag_result.get("answer", "")
    used_context = rag_result.get("used_context", False)
    raw_sources = rag_result.get("sources", [])
    parsed_sources = [
        Source(
            document_name=s.get("document_name", "Document"),
            page_number=int(s.get("page_number", 1)),
            excerpt=s.get("excerpt", ""),
        )
        for s in raw_sources
    ]

    # 4. Save user turn
    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session_id,
        role="user",
        content=query,
        sources="[]",
    )
    db.add(user_msg)

    # 5. Save assistant turn
    assistant_msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session_id,
        role="assistant",
        content=answer_text,
        sources=json.dumps([s.model_dump() for s in parsed_sources]),
    )
    db.add(assistant_msg)

    # 6. Log activity
    first_doc_id = request.document_ids[0] if request.document_ids else None
    log = ActivityLog(
        action="chat",
        document_id=first_doc_id,
        details=json.dumps({
            "session_id": session_id,
            "question_preview": query[:100],
            "sources_count": len(parsed_sources),
        }),
    )
    db.add(log)
    db.commit()

    return ChatResponse(
        answer=answer_text,
        response=answer_text,
        sources=parsed_sources,
        session_id=session_id,
        used_context=used_context,
    )


@router.get("/history", response_model=ChatHistoryResponse)
async def get_chat_history(
    session_id: str = Query(..., description="Target session UUID"),
    db: Session = Depends(get_db),
) -> ChatHistoryResponse:
    """Retrieve full conversation history for a given session."""
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )

    result_messages: List[ChatMessageResponse] = []
    for m in messages:
        try:
            sources_data = json.loads(m.sources) if m.sources else []
            sources_list = [
                Source(
                    document_name=s.get("document_name", "Document"),
                    page_number=int(s.get("page_number", 1)),
                    excerpt=s.get("excerpt", ""),
                )
                for s in sources_data
            ]
        except Exception:
            sources_list = []

        result_messages.append(
            ChatMessageResponse(
                id=m.id,
                session_id=m.session_id,
                role=m.role,
                content=m.content,
                sources=sources_list,
                created_at=m.created_at,
            )
        )

    return ChatHistoryResponse(
        session_id=session_id,
        messages=result_messages,
    )


@router.delete("/history")
async def clear_chat_history(
    session_id: str = Query(..., description="Target session UUID"),
    db: Session = Depends(get_db),
) -> dict:
    """Clear conversation history for a given session."""
    deleted_count = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .delete(synchronize_session=False)
    )
    db.commit()

    return {
        "message": f"Successfully cleared {deleted_count} messages.",
        "session_id": session_id,
    }
