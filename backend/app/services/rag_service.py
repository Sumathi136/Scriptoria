import os
from typing import Any
import chromadb
from flask import current_app
from sentence_transformers import SentenceTransformer


_EMBEDDER_CACHE: dict[str, SentenceTransformer] = {}


def get_embedder(model_name: str) -> SentenceTransformer:
    if model_name not in _EMBEDDER_CACHE:
        _EMBEDDER_CACHE[model_name] = SentenceTransformer(model_name)
    return _EMBEDDER_CACHE[model_name]


class RAGService:
    """Project-isolated ChromaDB + Hugging Face SentenceTransformer RAG service."""

    COLLECTION_NAME = "scriptoria_projects"

    def __init__(self, persist_dir: str | None = None, model_name: str | None = None, ephemeral: bool = False):
        self.persist_dir = persist_dir or self._get_config("CHROMA_PERSIST_DIR", "./chroma_db")
        self.model_name = model_name or self._get_config(
            "EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
        )
        if ephemeral:
            self.client = chromadb.EphemeralClient()
        else:
            os.makedirs(self.persist_dir, exist_ok=True)
            self.client = chromadb.PersistentClient(path=self.persist_dir)
        self.collection = self.client.get_or_create_collection(name=self.COLLECTION_NAME)

    @staticmethod
    def _get_config(key: str, default: str) -> str:
        try:
            return current_app.config.get(key) or os.getenv(key, default)
        except RuntimeError:
            return os.getenv(key, default)

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        model = get_embedder(self.model_name)
        embeddings = model.encode(texts, convert_to_numpy=True)
        return [vec.tolist() for vec in embeddings]

    @staticmethod
    def build_project_chunks(project: Any) -> list[dict[str, str]]:
        chunks: list[dict[str, str]] = []
        pid = str(project.id)

        chunks.append(
            {
                "id": f"proj-{pid}-overview",
                "doc_type": "project",
                "text": (
                    f"Project Title: {project.title}\n"
                    f"Genre: {project.genre} | Language: {project.language} | Duration: {project.duration} min\n"
                    f"Tone: {project.tone} | Target Audience: {project.target_audience}\n"
                    f"Story Idea: {project.story_idea}"
                ),
            }
        )

        if project.story:
            s = project.story
            meta = s.metadata_json or {}
            chunks.append(
                {
                    "id": f"proj-{pid}-story",
                    "doc_type": "story",
                    "text": (
                        f"Logline: {s.logline}\n"
                        f"Short Synopsis: {s.synopsis}\n"
                        f"Detailed Synopsis: {s.detailed_synopsis}\n"
                        f"Main Conflict: {meta.get('mainConflict', '')}\n"
                        f"Themes: {meta.get('themes', '')}\n"
                        f"Suggested Ending: {meta.get('suggestedEnding', '')}\n"
                        f"Structure: {s.structure_json or {}}"
                    ),
                }
            )

        for char in project.characters or []:
            chunks.append(
                {
                    "id": f"proj-{pid}-char-{char.id}",
                    "doc_type": "character",
                    "text": (
                        f"Character: {char.name} (Age: {char.age}, Role: {char.role}, Category: {char.category})\n"
                        f"Appearance: {char.appearance}\n"
                        f"Personality: {char.personality}\n"
                        f"Background: {char.background}\n"
                        f"Motivation: {char.motivation}\n"
                        f"Goals: {char.goals}\n"
                        f"Relationships: {char.relationships}"
                    ),
                }
            )

        if project.screenplay and project.screenplay.scenes:
            for scene in project.screenplay.scenes:
                chunks.append(
                    {
                        "id": f"proj-{pid}-scene-{scene.id}",
                        "doc_type": "scene",
                        "text": (
                            f"Scene {scene.scene_number}: {scene.heading}\n"
                            f"Location: {scene.location} ({scene.int_ext} {scene.time_of_day})\n"
                            f"Characters Present: {', '.join(scene.characters_json or [])}\n"
                            f"Description: {scene.description}\n"
                            f"Screenplay Content:\n{scene.content}"
                        ),
                    }
                )

        if project.production_plan:
            p = project.production_plan
            chunks.append(
                {
                    "id": f"proj-{pid}-production",
                    "doc_type": "production",
                    "text": (
                        f"Production Plan: {p.production_days} days, Currency: {p.currency}, "
                        f"Estimated Budget: {p.estimated_budget}\n"
                        f"Notes: {p.production_notes}"
                    ),
                }
            )

        return chunks

    def index_project(self, project: Any) -> int:
        pid = str(project.id)
        # Remove stale chunks for this project before re-indexing
        self.collection.delete(where={"project_id": pid})

        chunks = self.build_project_chunks(project)
        if not chunks:
            return 0

        texts = [c["text"] for c in chunks]
        embeddings = self.embed_texts(texts)
        self.collection.add(
            ids=[c["id"] for c in chunks],
            documents=texts,
            embeddings=embeddings,
            metadatas=[{"project_id": pid, "doc_type": c["doc_type"]} for c in chunks],
        )
        return len(chunks)

    def query_project(self, project_id: int, query: str, top_k: int = 5) -> list[str]:
        pid = str(project_id)
        existing = self.collection.get(where={"project_id": pid})
        if not existing or not existing.get("ids"):
            return []

        query_vec = self.embed_texts([query])[0]
        n_results = min(top_k, len(existing["ids"]))
        results = self.collection.query(
            query_embeddings=[query_vec],
            n_results=n_results,
            where={"project_id": pid},
        )
        docs = results.get("documents") or [[]]
        return docs[0] if docs else []
