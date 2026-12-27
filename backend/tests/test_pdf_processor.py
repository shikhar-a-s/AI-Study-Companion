"""Tests for PDFProcessor service."""

import pytest
import pymupdf as fitz
from app.services.pdf_processor import PDFProcessor


@pytest.fixture
def processor() -> PDFProcessor:
    """Fixture providing a configured PDFProcessor instance."""
    return PDFProcessor(chunk_size=200, chunk_overlap=50)


def test_chunk_creation(processor: PDFProcessor) -> None:
    """Test that text is split into chunks with expected schema and offsets."""
    sample_pages = [
        {
            "page_num": 1,
            "text": (
                "Artificial intelligence and machine learning form the foundation of modern automated systems. "
                "Supervised learning algorithms infer patterns from labeled training datasets to predict labels. "
                "Unsupervised learning finds hidden groupings or representations in unlabeled data."
            ),
        },
        {
            "page_num": 2,
            "text": (
                "Deep learning architectures such as Convolutional Neural Networks and Transformers "
                "have revolutionized computer vision and natural language processing tasks."
            ),
        },
    ]

    doc_id = "doc_test_123"
    filename = "ai_course.pdf"

    chunks = processor.create_chunks(pages=sample_pages, doc_id=doc_id, filename=filename)

    assert len(chunks) >= 2
    for chunk in chunks:
        assert "chunk_id" in chunk
        assert chunk["doc_id"] == doc_id
        assert chunk["filename"] == filename
        assert chunk["page_num"] in [1, 2]
        assert len(chunk["text"]) > 0
        assert chunk["char_start"] >= 0
        assert chunk["char_end"] > chunk["char_start"]


def test_metadata_preservation(processor: PDFProcessor) -> None:
    """Verify that page numbers and document identifiers are strictly preserved."""
    sample_pages = [
        {"page_num": 42, "text": "This is content from page 42 discussing gradient descent optimization."},
    ]

    chunks = processor.create_chunks(
        pages=sample_pages,
        doc_id="doc_opt_99",
        filename="optimization.pdf",
    )

    assert len(chunks) == 1
    chunk = chunks[0]
    assert chunk["page_num"] == 42
    assert chunk["doc_id"] == "doc_opt_99"
    assert chunk["filename"] == "optimization.pdf"
    assert "gradient descent" in chunk["text"]


def test_empty_and_scanned_pdf_handling(tmp_path, processor: PDFProcessor) -> None:
    """Test handling of blank or scanned PDFs with no selectable text."""
    blank_pdf_path = tmp_path / "blank.pdf"
    doc = fitz.open()
    doc.new_page()  # Blank page
    doc.save(str(blank_pdf_path))
    doc.close()

    result = processor.process_pdf(
        file_path=str(blank_pdf_path),
        doc_id="blank_doc_1",
        filename="blank.pdf",
    )

    assert result["page_count"] == 1
    assert result["is_scanned"] is True
    assert len(result["chunks"]) == 0
    assert "scanned" in result["message"].lower()


def test_real_pdf_extraction_pipeline(tmp_path, processor: PDFProcessor) -> None:
    """Create a real PDF with text and test full extraction and chunking pipeline."""
    pdf_path = tmp_path / "sample_course.pdf"
    doc = fitz.open()
    page1 = doc.new_page()
    page1.insert_text((50, 50), "Chapter 1: Foundations of Statistical Mechanics and Thermodynamics.")
    page2 = doc.new_page()
    page2.insert_text((50, 50), "Chapter 2: Quantum States, Wavefunctions, and the Schrodinger Equation.")
    doc.save(str(pdf_path))
    doc.close()

    result = processor.process_pdf(
        file_path=str(pdf_path),
        doc_id="sample_doc_abc",
        filename="sample_course.pdf",
    )

    assert result["page_count"] == 2
    assert result["is_scanned"] is False
    assert len(result["chunks"]) >= 2
    page_numbers = {c["page_num"] for c in result["chunks"]}
    assert 1 in page_numbers
    assert 2 in page_numbers
