"""ChromaDB retrieval service for vector indexing and semantic search."""

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
import chromadb
from app.config import settings

logger = logging.getLogger(__name__)


class ChromaRetriever:
    """Manages persistent vector storage and semantic retrieval via ChromaDB."""

    def __init__(self, chroma_path: str) -> None:
        self.chroma_path = chroma_path
        Path(chroma_path).mkdir(parents=True, exist_ok=True)
        self.client = chromadb.PersistentClient(path=self.chroma_path)
        self.collection = self.client.get_or_create_collection(
            name="course_materials",
            metadata={"hnsw:space": "cosine"},
        )
        logger.info(f"Initialized ChromaDB collection 'course_materials' at {chroma_path}")

    def add_chunks(self, chunks: List[Dict[str, Any]], embeddings: List[List[float]]) -> None:
        """
        Store chunks with text, metadata, and pre-computed embeddings into ChromaDB.

        Args:
            chunks: List of chunk dictionaries.
            embeddings: List of embedding vectors corresponding to chunks.
        """
        if not chunks or not embeddings:
            return

        batch_size = 500
        for i in range(0, len(chunks), batch_size):
            chunk_batch = chunks[i : i + batch_size]
            emb_batch = embeddings[i : i + batch_size]

            ids = [c["chunk_id"] for c in chunk_batch]
            documents = [c["text"] for c in chunk_batch]
            metadatas = [
                {
                    "doc_id": str(c["doc_id"]),
                    "filename": str(c.get("filename", "")),
                    "page_num": int(c.get("page_num", 1)),
                }
                for c in chunk_batch
            ]

            self.collection.upsert(
                ids=ids,
                embeddings=emb_batch,
                documents=documents,
                metadatas=metadatas,
            )
        logger.info(f"Successfully indexed {len(chunks)} chunks in ChromaDB.")

    def search(
        self,
        query_embedding: List[float],
        n_results: int = 5,
        doc_ids: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Perform semantic similarity search over indexed chunks.

        Args:
            query_embedding: Vector representation of the query.
            n_results: Max number of top relevant chunks to return.
            doc_ids: Optional list of document IDs to restrict search scope.

        Returns:
            List of dictionaries: {text, doc_id, filename, page_num, score}.
        """
        total_count = self.collection.count()
        if total_count == 0:
            return []

        # Clamp n_results to total available items
        limit = min(n_results, total_count)

        where_clause: Optional[Dict[str, Any]] = None
        if doc_ids:
            clean_ids = [d for d in doc_ids if d]
            if len(clean_ids) == 1:
                where_clause = {"doc_id": clean_ids[0]}
            elif len(clean_ids) > 1:
                where_clause = {"doc_id": {"$in": clean_ids}}

        try:
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=limit,
                where=where_clause,
                include=["documents", "metadatas", "distances"],
            )
        except Exception as e:
            logger.error(f"Error querying ChromaDB: {e}")
            return []

        formatted: List[Dict[str, Any]] = []
        if not results or not results.get("documents") or not results["documents"][0]:
            return formatted

        docs = results["documents"][0]
        metas = results.get("metadatas", [[]])[0]
        dists = results.get("distances", [[]])[0]

        for i in range(len(docs)):
            dist = dists[i] if i < len(dists) else 1.0
            meta = metas[i] if i < len(metas) else {}
            # Cosine similarity roughly (1.0 - distance)
            sim_score = max(0.0, round(1.0 - float(dist), 4))

            formatted.append({
                "text": docs[i],
                "doc_id": meta.get("doc_id", ""),
                "filename": meta.get("filename", ""),
                "page_num": int(meta.get("page_num", 1)),
                "score": sim_score,
            })

        return formatted

    def delete_document(self, doc_id: str) -> None:
        """
        Remove all chunks associated with a specific document ID.

        Args:
            doc_id: UUID of document to delete.
        """
        try:
            self.collection.delete(where={"doc_id": doc_id})
            logger.info(f"Deleted chunks for document {doc_id} from ChromaDB.")
        except Exception as e:
            logger.warning(f"Could not delete chunks for document {doc_id}: {e}")

    def get_document_chunks(self, doc_id: str) -> List[Dict[str, Any]]:
        """
        Retrieve all chunks belonging to a single document.

        Args:
            doc_id: Target document UUID.

        Returns:
            List of chunk records with text, metadata, and chunk_id.
        """
        try:
            results = self.collection.get(
                where={"doc_id": doc_id},
                include=["documents", "metadatas"],
            )
        except Exception as e:
            logger.error(f"Failed to fetch chunks for document {doc_id}: {e}")
            return []

        chunks: List[Dict[str, Any]] = []
        if not results or not results.get("ids"):
            return chunks

        ids = results["ids"]
        docs = results.get("documents", [])
        metas = results.get("metadatas", [])

        for i in range(len(ids)):
            meta = metas[i] if i < len(metas) else {}
            chunks.append({
                "chunk_id": ids[i],
                "text": docs[i] if i < len(docs) else "",
                "doc_id": meta.get("doc_id", doc_id),
                "filename": meta.get("filename", ""),
                "page_num": int(meta.get("page_num", 1)),
            })

        # Sort chunks by page number
        chunks.sort(key=lambda x: x["page_num"])
        return chunks


retriever = ChromaRetriever(chroma_path=settings.CHROMA_DB_PATH)
