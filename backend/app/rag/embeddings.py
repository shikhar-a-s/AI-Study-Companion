"""Sentence Transformers embedding service."""

import logging
from typing import List, Union
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Generates vector embeddings using Sentence Transformers."""

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        self._model: Union[SentenceTransformer, None] = None

    @property
    def model(self) -> SentenceTransformer:
        """Lazy load SentenceTransformer model on first usage."""
        if self._model is None:
            logger.info(f"Loading SentenceTransformer model: {self.model_name}")
            self._model = SentenceTransformer(self.model_name)
        return self._model

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """
        Batch encode texts and return embeddings as list of float lists.

        Args:
            texts: List of string chunks to encode.

        Returns:
            List of float embedding vectors.
        """
        if not texts:
            return []

        try:
            embeddings = self.model.encode(
                texts,
                show_progress_bar=False,
                convert_to_numpy=True,
                normalize_embeddings=True,
            )
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"Error generating text embeddings: {e}")
            raise RuntimeError(f"Embedding generation failed: {str(e)}") from e

    def embed_query(self, query: str) -> List[float]:
        """
        Encode single query string into vector embedding.

        Args:
            query: Query text string.

        Returns:
            List of floats representing query embedding.
        """
        if not query or not query.strip():
            return [0.0] * 384  # Default dimension for all-MiniLM-L6-v2

        try:
            embedding = self.model.encode(
                query.strip(),
                show_progress_bar=False,
                convert_to_numpy=True,
                normalize_embeddings=True,
            )
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Error generating query embedding: {e}")
            raise RuntimeError(f"Query embedding failed: {str(e)}") from e


embedding_service = EmbeddingService()
