"""Learning analytics and progress tracking routes."""

import json
import logging
from typing import Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import ActivityLog, ChatMessage, Document, QuizSession
from app.models.schemas import ActivityLogItem, ProgressResponse, ScoreHistoryItem

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/progress", tags=["Progress"])


@router.get("/", response_model=ProgressResponse)
async def get_progress_overview(
    db: Session = Depends(get_db),
) -> ProgressResponse:
    """
    Get comprehensive learning statistics:
    total documents, total chat questions asked, quizzes completed,
    average quiz score, recent activities, and score progression over time.
    """
    # 1. Total documents
    total_docs = db.query(func.count(Document.id)).scalar() or 0

    # 2. Total user chat queries
    total_chats = (
        db.query(func.count(ChatMessage.id))
        .filter(ChatMessage.role == "user")
        .scalar()
        or 0
    )

    # 3. Quiz stats
    quizzes_count = db.query(func.count(QuizSession.id)).scalar() or 0
    avg_score_raw = db.query(func.avg(QuizSession.score)).scalar()
    avg_score = round(float(avg_score_raw), 2) if avg_score_raw is not None else 0.0

    # 4. Recent activities
    recent_logs = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .limit(10)
        .all()
    )
    activity_items: List[ActivityLogItem] = []
    for log in recent_logs:
        try:
            parsed_details = json.loads(log.details) if log.details else {}
        except Exception:
            parsed_details = {}

        activity_items.append(
            ActivityLogItem(
                id=log.id,
                action=log.action,
                document_id=log.document_id,
                details=parsed_details,
                created_at=log.created_at,
            )
        )

    # 5. Score history with document names
    quiz_sessions = (
        db.query(QuizSession)
        .order_by(QuizSession.created_at.asc())
        .limit(30)
        .all()
    )

    # Map document IDs to names for readability
    doc_ids = {s.document_id for s in quiz_sessions}
    doc_name_map: Dict[str, str] = {}
    if doc_ids:
        docs = db.query(Document.id, Document.original_name).filter(Document.id.in_(doc_ids)).all()
        doc_name_map = {d[0]: d[1] for d in docs}

    score_history: List[ScoreHistoryItem] = []
    for s in quiz_sessions:
        score_history.append(
            ScoreHistoryItem(
                date=s.created_at.strftime("%Y-%m-%d %H:%M"),
                score=s.score,
                quiz_type=s.quiz_type,
                document_name=doc_name_map.get(s.document_id, "Document"),
            )
        )

    return ProgressResponse(
        total_documents=total_docs,
        total_chats=total_chats,
        quizzes_completed=quizzes_count,
        average_score=avg_score,
        recent_activity=activity_items,
        score_history=score_history,
    )
