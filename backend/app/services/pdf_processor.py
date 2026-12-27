"""PDF processing service for text extraction and chunking."""

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
import pymupdf as fitz
from langchain_text_splitters import RecursiveCharacterTextSplitter

logger = logging.getLogger(__name__)


class PDFProcessor:
    """Extracts text from PDF documents and generates chunks for vector search."""

    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200) -> None:
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    def extract_text(self, file_path: str) -> Dict[str, Any]:
        """
        Open PDF with PyMuPDF, extract text page-by-page preserving page numbers.

        Args:
            file_path: Absolute or relative path to PDF file.

        Returns:
            Dict containing pages list, total_pages, and metadata.
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"PDF file not found at: {file_path}")

        pages: List[Dict[str, Any]] = []
        metadata: Dict[str, Any] = {}
        total_pages = 0

        try:
            doc = fitz.open(str(path))
            total_pages = len(doc)
            metadata = doc.metadata or {}

            for page_idx in range(total_pages):
                page = doc.load_page(page_idx)
                # Extract text using PyMuPDF
                text = page.get_text("text") or ""
                # Clean zero-width and unprintable characters while preserving formatting
                cleaned_text = text.replace("\x00", "").strip()

                pages.append({
                    "page_num": page_idx + 1,  # 1-indexed page number
                    "text": cleaned_text,
                })

            doc.close()
        except Exception as e:
            logger.error(f"Error extracting text from PDF {file_path}: {e}")
            raise RuntimeError(f"Failed to extract text from PDF: {str(e)}") from e

        return {
            "pages": pages,
            "total_pages": total_pages,
            "metadata": metadata,
        }

    def create_chunks(self, pages: List[Dict[str, Any]], doc_id: str, filename: str) -> List[Dict[str, Any]]:
        """
        Split each page's text into overlapping chunks, tracking page numbers and offsets.

        Args:
            pages: List of page dictionaries with page_num and text.
            doc_id: Unique identifier of document.
            filename: Original name of document.

        Returns:
            List of chunk dictionaries.
        """
        chunks: List[Dict[str, Any]] = []

        for page in pages:
            page_num = page.get("page_num", 1)
            page_text = page.get("text", "")

            if not page_text or not page_text.strip():
                continue

            raw_chunks = self.splitter.split_text(page_text)
            current_search_idx = 0

            for chunk_idx, chunk_text in enumerate(raw_chunks):
                chunk_str = chunk_text.strip()
                if not chunk_str:
                    continue

                # Locate character offsets in page text
                char_start = page_text.find(chunk_str, current_search_idx)
                if char_start != -1:
                    char_end = char_start + len(chunk_str)
                    current_search_idx = char_start + 1
                else:
                    char_start = 0
                    char_end = len(chunk_str)

                chunk_id = f"{doc_id}_p{page_num}_c{chunk_idx + 1}"
                chunks.append({
                    "chunk_id": chunk_id,
                    "doc_id": doc_id,
                    "filename": filename,
                    "page_num": page_num,
                    "text": chunk_str,
                    "char_start": char_start,
                    "char_end": char_end,
                })

        return chunks

    def process_pdf(self, file_path: str, doc_id: str, filename: str) -> Dict[str, Any]:
        """
        Full PDF processing pipeline: extract text, evaluate readability, and generate chunks.

        Args:
            file_path: Path to target PDF file.
            doc_id: Document UUID.
            filename: Name of the original file.

        Returns:
            Dict with chunks, page_count, is_scanned flag, and status message.
        """
        extracted = self.extract_text(file_path)
        pages = extracted["pages"]
        page_count = extracted["total_pages"]

        # Check if PDF contains selectable text
        total_extracted_chars = sum(len(p.get("text", "")) for p in pages)
        is_scanned = total_extracted_chars < 50 and page_count > 0

        chunks = self.create_chunks(pages, doc_id=doc_id, filename=filename)

        if is_scanned:
            message = (
                "Document appears to be scanned or contains image-only pages with little or no "
                "extractable text. Chunks could not be generated for vector search."
            )
        else:
            message = f"Successfully processed {page_count} pages and generated {len(chunks)} chunks."

        return {
            "chunks": chunks,
            "page_count": page_count,
            "is_scanned": is_scanned,
            "message": message,
        }


pdf_processor = PDFProcessor()
