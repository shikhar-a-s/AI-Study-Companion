"""Quiz generation, submission, and assessment routes."""

import json
import logging
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.db_models import ActivityLog, Document, QuizSession
from app.models.schemas import (
    QuizGenerateRequest,
    QuizResponse,
    QuizResultDetail,
    QuizResultResponse,
    QuizSessionResponse,
    QuizSubmitRequest,
)
from app.rag.retriever import retriever
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/quizzes", tags=["Quizzes"])


@router.post("/generate", response_model=QuizResponse)
async def generate_quiz(
    request: QuizGenerateRequest,
    db: Session = Depends(get_db),
) -> QuizResponse:
    """
    Generate an interactive quiz based on course document materials.
    Retrieves document chunks from ChromaDB and calls Gemini with the requested
    quiz type (mcq, true_false, fill_blank, short_answer) and difficulty.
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
            detail="No indexed text found for this document. Cannot generate quiz.",
        )

    combined_text = "\n\n".join(c["text"] for c in chunks if c.get("text"))
    if not combined_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document text is empty; cannot generate quiz.",
        )

    # 3. Call Gemini service
    questions = gemini_service.generate_quiz(
        text=combined_text,
        quiz_type=request.quiz_type,
        difficulty=request.difficulty,
        num_questions=request.num_questions,
    )

    quiz_id = str(uuid.uuid4())

    return QuizResponse(
        quiz_id=quiz_id,
        document_id=doc.id,
        quiz_type=request.quiz_type,
        difficulty=request.difficulty,
        questions=questions,
    )


@router.post("/submit", response_model=QuizResultResponse)
async def submit_quiz(
    submission: QuizSubmitRequest,
    db: Session = Depends(get_db),
) -> QuizResultResponse:
    """
    Evaluate user quiz answers, calculate score, persist quiz session, and return detailed feedback.
    """
    # Validate document
    doc = db.query(Document).filter(Document.id == submission.document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{submission.document_id}' not found.",
        )

    # Map questions data by question ID
    q_data_map: Dict[str, Dict[str, Any]] = {}
    if submission.questions_data:
        for q in submission.questions_data:
            qid = str(q.get("id", ""))
            if qid:
                q_data_map[qid] = q

    results: List[QuizResultDetail] = []
    correct_count = 0
    total_questions = len(submission.answers)

    for ans in submission.answers:
        qid = ans.question_id
        q_meta = q_data_map.get(qid, {})
        question_text = q_meta.get("question", f"Question {qid}")
        expected_ans = q_meta.get("correct_answer") or q_meta.get("model_answer", "N/A")
        explanation = q_meta.get("explanation", "Review course material for detailed context.")

        user_val = str(ans.user_answer).strip().lower() if ans.user_answer is not None else ""
        expected_val = str(expected_ans).strip().lower()

        # Check correctness based on type
        if submission.quiz_type in ["mcq", "true_false"]:
            is_correct = (user_val == expected_val) or (
                len(user_val) == 1 and expected_val.startswith(user_val)
            )
        elif submission.quiz_type == "fill_blank":
            is_correct = (user_val == expected_val) or (
                expected_val != "n/a" and user_val in expected_val and len(user_val) >= 3
            )
        else:  # short_answer
            is_correct = len(user_val) > 20  # Conceptual credit for substantial answer

        if is_correct:
            correct_count += 1

        results.append(
            QuizResultDetail(
                question_id=qid,
                question=question_text,
                user_answer=ans.user_answer,
                correct_answer=expected_ans,
                is_correct=is_correct,
                explanation=explanation,
            )
        )

    score_pct = round((correct_count / total_questions * 100.0) if total_questions > 0 else 0.0, 2)

    # Save QuizSession in DB
    session_id = str(uuid.uuid4())
    session_record = QuizSession(
        id=session_id,
        document_id=submission.document_id,
        quiz_type=submission.quiz_type,
        difficulty=submission.difficulty,
        total_questions=total_questions,
        correct_answers=correct_count,
        score=score_pct,
        questions_data=json.dumps([r.model_dump() for r in results]),
        created_at=datetime.utcnow(),
    )
    db.add(session_record)

    # Log activity
    log = ActivityLog(
        action="quiz",
        document_id=submission.document_id,
        details=json.dumps({
            "quiz_type": submission.quiz_type,
            "difficulty": submission.difficulty,
            "score": score_pct,
            "correct_answers": correct_count,
            "total_questions": total_questions,
        }),
    )
    db.add(log)
    db.commit()
    db.refresh(session_record)

    return QuizResultResponse(
        id=session_record.id,
        document_id=session_record.document_id,
        quiz_type=session_record.quiz_type,
        difficulty=session_record.difficulty,
        total_questions=total_questions,
        correct_answers=correct_count,
        score=score_pct,
        results=results,
        created_at=session_record.created_at,
    )


@router.get("/history", response_model=List[QuizSessionResponse])
async def get_quiz_history(
    document_id: Optional[str] = Query(None, description="Optional filter by document ID"),
    db: Session = Depends(get_db),
) -> List[QuizSessionResponse]:
    """Retrieve history of completed quiz sessions."""
    query = db.query(QuizSession)
    if document_id:
        query = query.filter(QuizSession.document_id == document_id)

    sessions = query.order_by(QuizSession.created_at.desc()).limit(50).all()
    return [QuizSessionResponse.model_validate(s) for s in sessions]
