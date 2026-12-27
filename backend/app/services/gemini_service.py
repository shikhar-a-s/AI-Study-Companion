"""Gemini AI Service integrating google-genai SDK for RAG, summaries, quizzes, and puzzles."""

import json
import logging
import re
from typing import Any, Dict, List, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.config import settings

logger = logging.getLogger(__name__)


class GeminiService:
    """Wrapper around Google Gemini API using google-genai SDK."""

    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = (
            api_key or settings.GEMINI_API_KEY or "AQ.Ab8RN6LnDaH-r2nHUMBOxVHESmgxmW7kdGcxWXZN1BfRMkPZcg"
        ).strip()
        self.model = "gemini-2.0-flash"
        self.fallback_models = [
            "gemini-2.5-flash",
            "gemini-1.5-flash",
            "gemini-3.5-flash",
            "gemini-3.8-flash",
            "gemini-3.1-flash-lite",
            "gemini-1.5-pro",
        ]
        self._client: Optional[genai.Client] = None

        if self.is_configured():
            try:
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Could not initialize Gemini Client on startup: {e}")

    def is_configured(self) -> bool:
        """Check if a valid Gemini API key is configured."""
        return bool(self.api_key and self.api_key != "your_gemini_api_key_here")

    @property
    def client(self) -> Optional[genai.Client]:
        """Lazy load or return initialized Client."""
        if self._client is None and self.is_configured():
            try:
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.error(f"Failed to initialize Gemini Client: {e}")
        return self._client

    def _generate_with_fallback(
        self,
        contents: Any,
        config: Optional[types.GenerateContentConfig] = None,
    ) -> Any:
        """
        Generate content using primary model with automatic fallback to secondary models.
        """
        if not self.client:
            raise RuntimeError("Gemini client is not configured.")

        candidate_models = [self.model] + [m for m in self.fallback_models if m != self.model]
        last_error: Optional[Exception] = None

        for model_name in candidate_models:
            try:
                return self.client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=config,
                )
            except Exception as e:
                last_error = e
                logger.warning(f"Model '{model_name}' failed: {e}. Trying fallback...")

        if last_error:
            raise last_error
        raise RuntimeError("No candidate Gemini models available.")

    def _clean_json_response(self, text: str) -> str:
        """Strip markdown code fences and whitespace from JSON response."""
        text = text.strip()
        # Remove ```json ... ``` or ``` ... ```
        if text.startswith("```"):
            lines = text.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            text = "\n".join(lines).strip()
        return text

    def _build_context_string(self, chunks: List[Dict[str, Any]]) -> str:
        """
        Format retrieved context chunks into structured context with citations.
        """
        if not chunks:
            return "No relevant context found in course materials."

        formatted_pieces: List[str] = []
        for i, chunk in enumerate(chunks, 1):
            filename = chunk.get("filename", "Document")
            page_num = chunk.get("page_num", 1)
            content = chunk.get("text", "").strip()
            formatted_pieces.append(f"[Source {i}: {filename}, Page: {page_num}]\n{content}")

        return "\n\n".join(formatted_pieces)

    def generate_rag_answer(
        self,
        question: str,
        context_chunks: List[Dict[str, Any]],
        chat_history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        """
        Generate grounded RAG answer using retrieved course context.

        Args:
            question: User's question.
            context_chunks: Relevant chunks from ChromaDB.
            chat_history: Optional list of previous {role, content} turns.

        Returns:
            Dict: {answer: str, used_context: bool, sources: list}
        """
        sources = [
            {
                "document_name": c.get("filename", "Unknown Document"),
                "page_number": int(c.get("page_num", 1)),
                "excerpt": (c.get("text", "")[:200] + "...") if len(c.get("text", "")) > 200 else c.get("text", ""),
            }
            for c in context_chunks
        ]

        if not self.is_configured() or not self.client:
            return {
                "answer": (
                    "Gemini API key is not configured. Please add a valid GEMINI_API_KEY "
                    "to your backend `.env` file to enable AI answers."
                ),
                "used_context": False,
                "sources": sources,
            }

        context_str = self._build_context_string(context_chunks)

        system_instruction = (
            "You are an expert AI Course Learning Assistant and patient academic tutor. "
            "Your objective is to help students understand course materials thoroughly.\n"
            "RULES:\n"
            "1. Base your answer PRIMARILY on the provided course material context below.\n"
            "2. If the context does not contain sufficient information to answer the question, clearly state: "
            "'The provided course materials do not contain sufficient information to fully answer this question.' "
            "and provide general educational guidance if helpful.\n"
            "3. Cite sources inline using [Source: filename, Page: N] whenever presenting facts.\n"
            "4. Keep explanations clear, structured, and easy to study.\n"
        )

        history_str = ""
        if chat_history:
            history_pieces = []
            for msg in chat_history[-6:]:  # Keep recent turns
                role = "Student" if msg.get("role") == "user" else "Tutor"
                history_pieces.append(f"{role}: {msg.get('content')}")
            if history_pieces:
                history_str = "Recent Conversation History:\n" + "\n".join(history_pieces) + "\n\n"

        prompt = (
            f"{history_str}"
            f"Course Materials Context:\n{context_str}\n\n"
            f"Student Question: {question}\n\n"
            f"Answer:"
        )

        try:
            response = self._generate_with_fallback(
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.3,
                ),
            )
            answer_text = response.text or "I could not generate an answer at this time."
            used_context = bool(context_chunks and "sufficient information" not in answer_text.lower())
            return {
                "answer": answer_text,
                "used_context": used_context,
                "sources": sources,
            }
        except APIError as e:
            logger.error(f"Gemini API error during RAG generation: {e}")
            return {
                "answer": f"Google Gemini API error ({e.code}): {e.message}. Please check your quota or try again.",
                "used_context": False,
                "sources": sources,
            }
        except Exception as e:
            logger.error(f"Unexpected error during RAG generation: {e}")
            return {
                "answer": f"An error occurred while generating the answer: {str(e)}",
                "used_context": False,
                "sources": sources,
            }

    def generate_summary(self, text: str, summary_type: str = "short") -> str:
        """
        Generate tailored summary for course document text.

        summary_type options: 'short', 'detailed', 'chapter', 'exam_points', 'definitions', 'revision'
        """
        if not self.is_configured() or not self.client:
            return (
                "Gemini API key is not configured. Please set GEMINI_API_KEY in your .env file "
                "to generate document summaries."
            )

        prompts_map = {
            "short": (
                "Provide a concise, high-level executive summary of this material in 3 to 5 clear bullet points, "
                "followed by a single concluding takeaway sentence."
            ),
            "detailed": (
                "Provide a detailed, comprehensive summary of the course document. Organize into logical sections "
                "with clear headings, bullet points, and thorough explanations of all key topics and mechanisms."
            ),
            "chapter": (
                "Break down the material section-by-section or chapter-by-chapter in chronological order. "
                "Summarize what each section covers with core ideas and supporting details."
            ),
            "exam_points": (
                "Extract high-yield exam preparation notes from this text. Focus on frequently tested concepts, "
                "crucial formulas/theories, key differences, common pitfalls, and memory tips."
            ),
            "definitions": (
                "Create a comprehensive glossary of all key technical terms, acronyms, principles, and concepts "
                "found in the text. Format each item as: **Term**: Definition and brief context."
            ),
            "revision": (
                "Generate a rapid-revision cheat sheet. Include quick-fire bullet points, essential formulas, "
                "key rules, and 5 rapid self-test questions with short answers."
            ),
        }
        prompts_map["chapter_wise"] = prompts_map["chapter"]
        prompts_map["last_minute"] = prompts_map["revision"]

        directive = prompts_map.get(summary_type.lower(), prompts_map["short"])

        prompt = (
            f"You are an academic learning assistant. Task: {directive}\n\n"
            f"Course Text:\n{text[:25000]}\n\n"  # Respect reasonable token limit
            f"Formatted Summary:"
        )

        try:
            response = self._generate_with_fallback(
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.2,
                ),
            )
            return response.text or "Summary could not be generated."
        except APIError as e:
            logger.error(f"Gemini API error during summary generation: {e}")
            return f"Gemini API error ({e.code}): {e.message}"
        except Exception as e:
            logger.error(f"Unexpected error during summary generation: {e}")
            return f"Summary generation failed: {str(e)}"

    def generate_quiz(
        self,
        text: str,
        quiz_type: str = "mcq",
        difficulty: str = "medium",
        num_questions: int = 5,
    ) -> List[Dict[str, Any]]:
        """
        Generate structured quiz questions based on document text.

        quiz_type: 'mcq', 'true_false', 'fill_blank', 'short_answer'
        """
        if not self.is_configured() or not self.client:
            # Return demo/placeholder quiz questions so frontend remains functional
            return [
                {
                    "id": "q_1",
                    "question": "Gemini API key is not configured. Is GEMINI_API_KEY set in .env?",
                    "quiz_type": "true_false",
                    "options": ["True", "False"],
                    "correct_answer": "False",
                    "explanation": "Please configure GEMINI_API_KEY in the backend .env file.",
                }
            ]

        type_instructions = {
            "mcq": (
                "Generate multiple-choice questions. Each question must have 4 distinct options labeled A, B, C, D. "
                "Format JSON array where each object has: "
                '{"id": "q_1", "question": "...", "quiz_type": "mcq", "options": ["Option A", "Option B", "Option C", "Option D"], '
                '"correct_answer": "Option A", "explanation": "Why this option is correct."}'
            ),
            "true_false": (
                "Generate True/False questions. "
                "Format JSON array where each object has: "
                '{"id": "q_1", "question": "Statement to evaluate...", "quiz_type": "true_false", "options": ["True", "False"], '
                '"correct_answer": "True", "explanation": "Explanation of fact."}'
            ),
            "fill_blank": (
                "Generate Fill-in-the-blank questions where a key term is replaced by '_____'. "
                "Format JSON array where each object has: "
                '{"id": "q_1", "question": "The powerhouse of the cell is the _____.", "quiz_type": "fill_blank", '
                '"correct_answer": "mitochondria", "explanation": "Detailed explanation."}'
            ),
            "short_answer": (
                "Generate conceptual short-answer test questions. "
                "Format JSON array where each object has: "
                '{"id": "q_1", "question": "Explain the concept of...", "quiz_type": "short_answer", '
                '"model_answer": "A comprehensive model answer...", "explanation": "Key grading criteria."}'
            ),
        }

        instruction = type_instructions.get(quiz_type.lower(), type_instructions["mcq"])

        prompt = (
            f"You are an academic test designer. Create a {num_questions}-question quiz at '{difficulty}' difficulty level "
            f"based strictly on the text provided.\n"
            f"{instruction}\n"
            f"CRITICAL: Return ONLY valid, parseable JSON array. No conversational text or markdown code formatting.\n\n"
            f"Course Text:\n{text[:20000]}\n"
        )

        try:
            response = self._generate_with_fallback(
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.3,
                    response_mime_type="application/json",
                ),
            )
            cleaned = self._clean_json_response(response.text or "[]")
            data = json.loads(cleaned)
            if isinstance(data, list):
                # Ensure ids are assigned
                for idx, q in enumerate(data, 1):
                    if not q.get("id"):
                        q["id"] = f"q_{idx}"
                    q["quiz_type"] = quiz_type
                return data
            return []
        except Exception as e:
            logger.error(f"Error parsing quiz JSON from Gemini: {e}")
            return [
                {
                    "id": "q_fallback_1",
                    "question": f"Failed to generate structured quiz: {str(e)}",
                    "quiz_type": quiz_type,
                    "options": ["Error"],
                    "correct_answer": "Error",
                    "explanation": "Please try again or check document length.",
                }
            ]

    def generate_puzzles(self, text: str, puzzle_type: str = "flashcards") -> Dict[str, Any]:
        """
        Generate interactive learning puzzle data: 'flashcards', 'match_following', 'fill_blank'.
        """
        if not self.is_configured() or not self.client:
            return {
                "error": "Gemini API key is not configured. Please set GEMINI_API_KEY in .env.",
                "items": [],
            }

        instructions_map = {
            "flashcards": (
                "Create 8 to 12 study flashcards from the text. Return a JSON object with a key 'flashcards', containing a list of: "
                '{"id": "fc_1", "front": "Concept or Question", "back": "Clear concise answer or explanation"}'
            ),
            "match_following": (
                "Create a match-the-following puzzle with 5 to 8 pairs. Return a JSON object with: "
                '{"pairs": [{"id": 1, "term": "Term/Concept", "definition": "Matching definition"}], '
                '"left_items": ["Term A", "Term B"], "right_items": ["Def B", "Def A"] (randomized right items)}'
            ),
            "fill_blank": (
                "Create 6 to 10 fill-in-the-blank puzzle items. Return a JSON object with a key 'fill_blank', containing a list of: "
                '{"id": "fb_1", "sentence": "Complete sentence with _____ as blank", "blank_word": "target_word", "hint": "Helpful hint"}'
            ),
        }

        instruction = instructions_map.get(puzzle_type.lower(), instructions_map["flashcards"])

        prompt = (
            f"You are an educational puzzle creator. Based on the following course text:\n"
            f"{instruction}\n"
            f"CRITICAL: Return ONLY valid, parseable JSON matching the requested structure.\n\n"
            f"Course Text:\n{text[:20000]}\n"
        )

        try:
            response = self._generate_with_fallback(
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.3,
                    response_mime_type="application/json",
                ),
            )
            cleaned = self._clean_json_response(response.text or "{}")
            return json.loads(cleaned)
        except Exception as e:
            logger.error(f"Error parsing puzzle JSON from Gemini: {e}")
            return {
                "error": f"Failed to generate {puzzle_type} puzzle: {str(e)}",
                "items": [],
            }


gemini_service = GeminiService()
