"""Integration and API endpoint tests using FastAPI TestClient."""

import io
import pytest
from fastapi.testclient import TestClient

from app.database.database import Base, engine
from app.main import app


@pytest.fixture(scope="module")
def client() -> TestClient:
    """Fixture providing a TestClient for the FastAPI app."""
    # Ensure tables are created for tests
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client


def test_health_endpoint(client: TestClient) -> None:
    """Test GET /api/health returns 200 with status ok and version 1.0.0."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["version"] == "1.0.0"


def test_upload_invalid_file(client: TestClient) -> None:
    """Test uploading a non-PDF file returns HTTP 400."""
    fake_file = io.BytesIO(b"This is a plain text file, not a PDF.")
    files = {"file": ("notes.txt", fake_file, "text/plain")}
    response = client.post("/api/documents/upload", files=files)
    assert response.status_code == 400
    data = response.json()
    assert "PDF" in data["error"] or "PDF" in str(data)


def test_get_documents_empty(client: TestClient) -> None:
    """Test GET /api/documents/ returns 200 and a valid list structure."""
    response = client.get("/api/documents/")
    assert response.status_code == 200
    data = response.json()
    assert "documents" in data
    assert "total" in data
    assert isinstance(data["documents"], list)


def test_summaries_validation_error_missing_doc(client: TestClient) -> None:
    """Test that requesting summary for non-existent document returns 404."""
    payload = {
        "document_id": "non-existent-uuid-123",
        "summary_type": "short",
    }
    response = client.post("/api/summaries/generate", json=payload)
    assert response.status_code == 404
