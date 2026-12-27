"""Tests for Word document (.docx) extraction and processing."""

import os
import tempfile
import pytest
import docx

from app.services.document_processor import document_processor


@pytest.fixture
def sample_docx_file():
    """Create a temporary .docx file with headings, paragraphs, and tables."""
    doc = docx.Document()
    doc.add_heading("Quantum Mechanics Overview", level=1)
    doc.add_paragraph(
        "Quantum mechanics is a fundamental theory in physics that provides a description "
        "of the physical properties of nature at the scale of atoms and subatomic particles."
    )
    doc.add_heading("Key Principles", level=2)
    doc.add_paragraph(
        "Wave-particle duality states that every quantum entity may be described as either a particle or a wave. "
        "The Heisenberg uncertainty principle states that the more precisely the position of some particle is determined, "
        "the less precisely its momentum can be known."
    )

    # Add a table
    table = doc.add_table(rows=3, cols=2)
    table.rows[0].cells[0].text = "Concept"
    table.rows[0].cells[1].text = "Equation"
    table.rows[1].cells[0].text = "Planck Relation"
    table.rows[1].cells[1].text = "E = hf"
    table.rows[2].cells[0].text = "de Broglie Wavelength"
    table.rows[2].cells[1].text = "lambda = h / p"

    with tempfile.NamedTemporaryFile(suffix=".docx", delete=False) as f:
        temp_path = f.name

    doc.save(temp_path)
    yield temp_path

    if os.path.exists(temp_path):
        os.remove(temp_path)


def test_docx_text_extraction(sample_docx_file):
    """Test extracting paragraphs, headings, and tables from .docx."""
    extracted = document_processor.extract_docx(sample_docx_file)
    assert "pages" in extracted
    assert extracted["total_pages"] >= 1

    combined_text = " ".join(p["text"] for p in extracted["pages"])
    assert "Quantum Mechanics Overview" in combined_text
    assert "Heisenberg uncertainty principle" in combined_text
    assert "Planck Relation" in combined_text
    assert "E = hf" in combined_text


def test_docx_chunking_and_metadata(sample_docx_file):
    """Test complete processing pipeline on .docx document."""
    doc_id = "test_doc_123"
    filename = "quantum_notes.docx"

    result = document_processor.process_document(
        file_path=sample_docx_file,
        doc_id=doc_id,
        filename=filename,
    )

    assert result["page_count"] >= 1
    assert len(result["chunks"]) >= 1
    assert not result["is_scanned"]

    first_chunk = result["chunks"][0]
    assert first_chunk["doc_id"] == doc_id
    assert first_chunk["filename"] == filename
    assert "page_num" in first_chunk
    assert "Quantum" in first_chunk["text"]


def test_txt_extraction_and_chunking():
    """Test plain text file extraction and chunking."""
    with tempfile.NamedTemporaryFile(suffix=".txt", delete=False, mode="w", encoding="utf-8") as f:
        f.write("Artificial intelligence is transforming education by enabling personalized learning paths.")
        temp_path = f.name

    try:
        result = document_processor.process_document(
            file_path=temp_path,
            doc_id="txt_doc_1",
            filename="ai_notes.txt",
        )
        assert result["page_count"] >= 1
        assert len(result["chunks"]) >= 1
        assert "Artificial intelligence" in result["chunks"][0]["text"]
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
