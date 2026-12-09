
import os
import re
import math
import hashlib
from typing import Any

import chromadb
from flask import current_app


class RAGService:
    """Project-isolated RAG using lightweight local text hashing."""

    # Separate collection so old model embeddings are never mixed with new ones.
    COLLECTION_NAME = "scriptoria_projects_hash_v1"
    VECTOR_SIZE = 384

    def __init__(
        self,
        persist_dir: str | None = None,
        model_name: str | None = None,
        ephemeral: bool = False,
    ):
        self.persist_dir = persist_dir or self._get_config(
            "CHROMA_PERSIST_DIR", "./chroma_db"
        )

        if ephemeral:
            self.client = chromadb.EphemeralClient()
        else:
            os.makedirs(self.persist_dir, exist_ok=True)
            self.client = chromadb.PersistentClient(path=self.persist_dir)

        self.collection = self.client.get_or_create_collection(
            name=self.COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )

    @staticmethod
    def _get_config(key: str, default: str) -> str:
        try:
            return current_app.config.get(key) or os.getenv(key, default)
        except RuntimeError:
            return os.getenv(key, default)

    @classmethod
    def embed_texts(cls, texts: list[str]) -> list[list[float]]:
        embeddings = []

        for text in texts:
            words = re.findall(r"\w+", (text or "").lower())

            features = list(words)
            features.extend(
                words[i] + "_" + words[i + 1]
                for i in range(len(words) - 1)
            )

            vector = [0.0] * cls.VECTOR_SIZE

            for feature in features:
                digest = hashlib.blake2b(
                    feature.encode("utf-8"),
                    digest_size=8,
                ).digest()

                index = int.from_bytes(digest[:4], "little") % cls.VECTOR_SIZE
                sign = 1.0 if digest[4] % 2 == 0 else -1.0
                vector[index] += sign

            magnitude = math.sqrt(sum(value * value for value in vector))

            if magnitude:
                vector = [value / magnitude for value in vector]

            embeddings.append(vector)

        return embeddings

    @staticmethod
    def build_project_chunks(project: Any) -> list[dict[str, str]]:
        chunks: list[dict[str, str]] = []
        pid = str(project.id)

        chunks.append({
            "id": f"proj-{pid}-overview",
            "doc_type": "project",
            "text": (
                f"Project Title: {project.title}\n"
                f"Genre: {project.genre} | Language: {project.language} | "
                f"Duration: {project.duration} min\n"
                f"Tone: {project.tone} | Target Audience: {project.target_audience}\n"
                f"Story Idea: {project.story_idea}"
            ),
        })

        if project.story:
            s = project.story
            meta = s.metadata_json or {}

            chunks.append({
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
            })

        for char in project.characters or []:
            chunks.append({
                "id": f"proj-{pid}-char-{char.id}",
                "doc_type": "character",
                "text": (
                    f"Character: {char.name} (Age: {char.age}, "
                    f"Role: {char.role}, Category: {char.category})\n"
                    f"Appearance: {char.appearance}\n"
                    f"Personality: {char.personality}\n"
                    f"Background: {char.background}\n"
                    f"Motivation: {char.motivation}\n"
                    f"Goals: {char.goals}\n"
                    f"Relationships: {char.relationships}"
                ),
            })

        if project.screenplay and project.screenplay.scenes:
            for scene in project.screenplay.scenes:
                chunks.append({
                    "id": f"proj-{pid}-scene-{scene.id}",
                    "doc_type": "scene",
                    "text": (
                        f"Scene {scene.scene_number}: {scene.heading}\n"
                        f"Location: {scene.location} "
                        f"({scene.int_ext} {scene.time_of_day})\n"
                        f"Characters Present: "
                        f"{', '.join(scene.characters_json or [])}\n"
                        f"Description: {scene.description}\n"
                        f"Screenplay Content:\n{scene.content}"
                    ),
                })

        if project.production_plan:
            p = project.production_plan

            chunks.append({
                "id": f"proj-{pid}-production",
                "doc_type": "production",
                "text": (
                    f"Production Plan: {p.production_days} days, "
                    f"Currency: {p.currency}, "
                    f"Estimated Budget: {p.estimated_budget}\n"
                    f"Notes: {p.production_notes}"
                ),
            })

        return chunks

    def index_project(self, project: Any) -> int:
        pid = str(project.id)

        chunks = self.build_project_chunks(project)

        # Remove only this project's previous entries in the new collection.
        self.collection.delete(where={"project_id": pid})

        if not chunks:
            return 0

        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.embed_texts(texts)

        self.collection.add(
            ids=[chunk["id"] for chunk in chunks],
            documents=texts,
            embeddings=embeddings,
            metadatas=[
                {
                    "project_id": pid,
                    "doc_type": chunk["doc_type"],
                }
                for chunk in chunks
            ],
        )

        return len(chunks)

    def query_project(
        self,
        project_id: int,
        query: str,
        top_k: int = 5,
    ) -> list[str]:
        pid = str(project_id)

        existing = self.collection.get(
            where={"project_id": pid}
        )

        if not existing or not existing.get("ids"):
            return []

        query_vector = self.embed_texts([query])[0]
        n_results = min(top_k, len(existing["ids"]))

        results = self.collection.query(
            query_embeddings=[query_vector],
            n_results=n_results,
            where={"project_id": pid},
        )

        documents = results.get("documents") or [[]]
        return documents[0] if documents else []

