"""Universal document processing service supporting PDF, Word (.docx), and plain text."""

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
import pymupdf as fitz
from langchain_text_splitters import RecursiveCharacterTextSplitter

try:
    import docx
except ImportError:
    docx = None

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Extracts text and chunks from PDF, Word (.docx), and Text documents."""

    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200) -> None:
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    def extract_pdf(self, file_path: str) -> Dict[str, Any]:
        """Extract text from PDF page-by-page."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found at: {file_path}")

        pages: List[Dict[str, Any]] = []
        metadata: Dict[str, Any] = {}

        try:
            doc = fitz.open(str(path))
            total_pages = len(doc)
            metadata = doc.metadata or {}

            for page_idx in range(total_pages):
                page = doc.load_page(page_idx)
                text = page.get_text("text") or ""
                cleaned_text = text.replace("\x00", "").strip()

                pages.append({
                    "page_num": page_idx + 1,
                    "text": cleaned_text,
                })

            doc.close()
        except Exception as e:
            logger.error(f"Error extracting text from PDF {file_path}: {e}")
            raise RuntimeError(f"Failed to extract text from PDF: {str(e)}") from e

        return {
            "pages": pages,
            "total_pages": len(pages),
            "metadata": metadata,
        }

    def extract_docx(self, file_path: str) -> Dict[str, Any]:
        """
        Extract text from Microsoft Word (.docx) document.
        Groups paragraphs, headings, and tables into logical sections (~400 words per section)
        to act as citation pages.
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found at: {file_path}")

        if docx is None:
            raise RuntimeError("python-docx is not installed. Please install it with 'pip install python-docx'.")

        try:
            doc = docx.Document(str(path))
        except Exception as e:
            logger.error(f"Error opening Word document {file_path}: {e}")
            raise RuntimeError(f"Failed to read Word document: {str(e)}") from e

        content_blocks: List[str] = []

        # 1. Extract paragraphs & headings
        for p in doc.paragraphs:
            p_text = p.text.strip()
            if not p_text:
                continue

            # Format headings distinctively
            if p.style and p.style.name and p.style.name.startswith("Heading"):
                content_blocks.append(f"\n### {p_text}\n")
            else:
                content_blocks.append(p_text)

        # 2. Extract tables
        for table_idx, table in enumerate(doc.tables, 1):
            table_lines: List[str] = [f"\n[Table {table_idx}]"]
            for row in table.rows:
                row_cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
                # Avoid duplicate adjacent cells from merged columns
                unique_cells = []
                for cell_str in row_cells:
                    if not unique_cells or cell_str != unique_cells[-1]:
                        unique_cells.append(cell_str)
                if any(unique_cells):
                    table_lines.append(" | ".join(unique_cells))
            if len(table_lines) > 1:
                content_blocks.append("\n".join(table_lines) + "\n")

        # 3. Group into logical sections of roughly 400 words (acting as pages for citations)
        pages: List[Dict[str, Any]] = []
        current_section_blocks: List[str] = []
        current_word_count = 0
        section_num = 1

        for block in content_blocks:
            words_in_block = len(block.split())
            if current_word_count + words_in_block > 400 and current_section_blocks:
                pages.append({
                    "page_num": section_num,
                    "text": "\n\n".join(current_section_blocks).strip(),
                })
                section_num += 1
                current_section_blocks = [block]
                current_word_count = words_in_block
            else:
                current_section_blocks.append(block)
                current_word_count += words_in_block

        # Add remaining blocks as the final section
        if current_section_blocks:
            pages.append({
                "page_num": section_num,
                "text": "\n\n".join(current_section_blocks).strip(),
            })

        if not pages:
            pages.append({"page_num": 1, "text": ""})

        return {
            "pages": pages,
            "total_pages": len(pages),
            "metadata": {"format": "docx", "sections": len(pages)},
        }

    def extract_txt(self, file_path: str) -> Dict[str, Any]:
        """Extract text from plain text or markdown file."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found at: {file_path}")

        try:
            raw_text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            raw_text = path.read_text(encoding="latin-1", errors="ignore")

        # Split into ~400-word pages
        words = raw_text.split()
        pages: List[Dict[str, Any]] = []
        page_size = 400

        for i in range(0, max(len(words), 1), page_size):
            chunk_words = words[i:i + page_size]
            pages.append({
                "page_num": (i // page_size) + 1,
                "text": " ".join(chunk_words).strip(),
            })

        return {
            "pages": pages,
            "total_pages": len(pages),
            "metadata": {"format": "txt"},
        }

    def create_chunks(self, pages: List[Dict[str, Any]], doc_id: str, filename: str) -> List[Dict[str, Any]]:
        """Split pages/sections into overlapping chunks with metadata."""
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

    def process_document(self, file_path: str, doc_id: str, filename: str) -> Dict[str, Any]:
        """
        Unified document processor for PDF, Word (.docx), and Text files.
        """
        ext = Path(filename).suffix.lower()

        if ext == ".pdf":
            extracted = self.extract_pdf(file_path)
        elif ext in [".docx", ".doc"]:
            extracted = self.extract_docx(file_path)
        elif ext in [".txt", ".md"]:
            extracted = self.extract_txt(file_path)
        else:
            raise ValueError(f"Unsupported file extension '{ext}'. Supported: .pdf, .docx, .doc, .txt, .md")

        pages = extracted["pages"]
        page_count = extracted["total_pages"]

        total_extracted_chars = sum(len(p.get("text", "")) for p in pages)
        is_scanned = total_extracted_chars < 50 and page_count > 0 and ext == ".pdf"

        chunks = self.create_chunks(pages, doc_id=doc_id, filename=filename)

        if is_scanned:
            message = (
                "Document appears to be scanned or contains image-only pages with little or no "
                "extractable text. Chunks could not be generated for vector search."
            )
        else:
            message = f"Successfully processed {page_count} pages/sections and generated {len(chunks)} chunks."

        return {
            "chunks": chunks,
            "page_count": page_count,
            "is_scanned": is_scanned,
            "message": message,
        }

    # Backward compatibility with existing pdf_processor interface
    def process_pdf(self, file_path: str, doc_id: str, filename: str) -> Dict[str, Any]:
        return self.process_document(file_path, doc_id, filename)


document_processor = DocumentProcessor()
# Alias for backwards compatibility
pdf_processor = document_processor
