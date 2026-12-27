"""SQLAlchemy Database Models."""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, ForeignKey
from app.database.database import Base


def generate_uuid() -> str:
    """Generate a UUID4 string."""
    return str(uuid.uuid4())


class Document(Base):
    """Uploaded PDF document record."""

    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    filename = Column(String(255), nullable=False)
    original_name = Column(String(255), nullable=False)
    file_path = Column(String(1024), nullable=False)
    page_count = Column(Integer, default=0, nullable=False)
    chunk_count = Column(Integer, default=0, nullable=False)
    status = Column(String(50), default="processing", nullable=False)  # 'processing', 'ready', 'error'
    file_size = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    def __repr__(self) -> str:
        return f"<Document id={self.id} filename={self.original_name} status={self.status}>"


class ChatMessage(Base):
    """Chat message history record."""

    __tablename__ = "chat_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    session_id = Column(String(36), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    sources = Column(Text, default="[]", nullable=False)  # JSON string of citations
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    def __repr__(self) -> str:
        return f"<ChatMessage id={self.id} session_id={self.session_id} role={self.role}>"


class QuizSession(Base):
    """Quiz session and performance record."""

    __tablename__ = "quiz_sessions"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    document_id = Column(String(36), nullable=False, index=True)
    quiz_type = Column(String(50), nullable=False)  # 'mcq', 'true_false', 'fill_blank', 'short_answer'
    difficulty = Column(String(50), nullable=False)  # 'easy', 'medium', 'hard'
    total_questions = Column(Integer, default=0, nullable=False)
    correct_answers = Column(Integer, default=0, nullable=False)
    score = Column(Float, default=0.0, nullable=False)  # Percentage score
    questions_data = Column(Text, default="[]", nullable=False)  # JSON string of questions and results
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    def __repr__(self) -> str:
        return f"<QuizSession id={self.id} doc={self.document_id} score={self.score}>"


class ActivityLog(Base):
    """User and system activity log record."""

    __tablename__ = "activity_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    action = Column(String(50), nullable=False)  # 'upload', 'chat', 'quiz', 'summary', 'puzzle'
    document_id = Column(String(36), nullable=True, index=True)
    details = Column(Text, default="{}", nullable=False)  # JSON string
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    def __repr__(self) -> str:
        return f"<ActivityLog id={self.id} action={self.action}>"
