"""Pydantic schemas for API request and response validation."""

from datetime import datetime
from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, Field, ConfigDict


# ============================================================================
# Common / Shared Schemas
# ============================================================================

class Source(BaseModel):
    """Source citation schema for RAG answers."""
    document_name: str
    page_number: int
    excerpt: str


# ============================================================================
# Document Schemas
# ============================================================================

class DocumentResponse(BaseModel):
    """Document metadata response."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    original_name: str
    page_count: int
    chunk_count: int
    status: str
    file_size: int
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    """List of documents response."""
    documents: List[DocumentResponse]
    total: int


# ============================================================================
# Chat Schemas
# ============================================================================

class ChatRequest(BaseModel):
    """Chat question request payload."""
    question: Optional[str] = Field(None, description="The user question or study prompt")
    message: Optional[str] = Field(None, description="Alternative field for user question")
    document_ids: Optional[List[str]] = Field(None, description="Optional document IDs to scope search")
    session_id: Optional[str] = Field(None, description="Optional existing session ID")

    @property
    def query_text(self) -> str:
        return (self.question or self.message or "").strip()


class ChatResponse(BaseModel):
    """Chat answer response payload."""
    answer: str
    response: Optional[str] = None
    sources: List[Source]
    session_id: str
    used_context: bool = True


class ChatMessageResponse(BaseModel):
    """Single chat message in history."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: str
    role: str
    content: str
    sources: List[Source]
    created_at: datetime


class ChatHistoryResponse(BaseModel):
    """Full chat session history."""
    session_id: str
    messages: List[ChatMessageResponse]


# ============================================================================
# Summary Schemas
# ============================================================================

class SummaryRequest(BaseModel):
    """Document summary request payload."""
    document_id: str = Field(..., description="Target document ID")
    summary_type: str = Field(
        "short",
        description="Type of summary: short, detailed, chapter, exam_points, definitions, revision",
    )


class SummaryResponse(BaseModel):
    """Summary generation response payload."""
    document_id: str
    document_name: str
    summary_type: str
    summary: str


# ============================================================================
# Quiz Schemas
# ============================================================================

class QuizGenerateRequest(BaseModel):
    """Quiz generation request payload."""
    document_id: str = Field(..., description="Target document ID")
    quiz_type: str = Field(
        "mcq",
        description="Quiz type: mcq, true_false, fill_blank, short_answer",
    )
    difficulty: str = Field("medium", description="Difficulty level: easy, medium, hard")
    num_questions: int = Field(5, ge=1, le=20, description="Number of questions (1-20)")


class QuizQuestionItem(BaseModel):
    """Individual quiz question item."""
    id: str
    question: str
    quiz_type: str
    options: Optional[List[str]] = None
    # correct_answer & explanation can be kept or hidden during presentation
    correct_answer: Optional[Any] = None
    explanation: Optional[str] = None
    model_answer: Optional[str] = None


class QuizResponse(BaseModel):
    """Generated quiz response payload."""
    quiz_id: str
    document_id: str
    quiz_type: str
    difficulty: str
    questions: List[Dict[str, Any]]


class QuizSubmitAnswer(BaseModel):
    """Single question submission answer."""
    question_id: str
    user_answer: Any


class QuizSubmitRequest(BaseModel):
    """Quiz submission payload."""
    quiz_id: Optional[str] = None
    document_id: str
    quiz_type: str
    difficulty: str = "medium"
    answers: List[QuizSubmitAnswer]
    # questions_data can contain original questions + correct answers if client holds it
    questions_data: Optional[List[Dict[str, Any]]] = None


class QuizResultDetail(BaseModel):
    """Result detail for a single answered question."""
    question_id: str
    question: str
    user_answer: Any
    correct_answer: Any
    is_correct: bool
    explanation: str


class QuizResultResponse(BaseModel):
    """Evaluated quiz result response payload."""
    id: str
    document_id: str
    quiz_type: str
    difficulty: str
    total_questions: int
    correct_answers: int
    score: float
    results: List[QuizResultDetail]
    created_at: datetime


class QuizSessionResponse(BaseModel):
    """Summary of a saved quiz session."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    document_id: str
    quiz_type: str
    difficulty: str
    total_questions: int
    correct_answers: int
    score: float
    created_at: datetime


# ============================================================================
# Puzzle Schemas
# ============================================================================

class PuzzleRequest(BaseModel):
    """Learning puzzle request payload."""
    document_id: str = Field(..., description="Target document ID")
    puzzle_type: str = Field(
        "flashcards",
        description="Puzzle type: flashcards, match_following, fill_blank",
    )


class PuzzleResponse(BaseModel):
    """Generated learning puzzle response payload."""
    document_id: str
    puzzle_type: str
    data: Union[Dict[str, Any], List[Any]]


# ============================================================================
# Progress & Stats Schemas
# ============================================================================

class ScoreHistoryItem(BaseModel):
    """Item representing a score over time."""
    date: str
    score: float
    quiz_type: str
    document_name: Optional[str] = None


class ActivityLogItem(BaseModel):
    """Item representing a logged activity."""
    id: str
    action: str
    document_id: Optional[str] = None
    details: Dict[str, Any]
    created_at: datetime


class ProgressResponse(BaseModel):
    """Comprehensive learning progress response."""
    total_documents: int
    total_chats: int
    quizzes_completed: int
    average_score: float
    recent_activity: List[ActivityLogItem]
    score_history: List[ScoreHistoryItem]
