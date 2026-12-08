from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.services.rag_service import RAGService


def _fake_embed_texts(self, texts):
    # Deterministic 4D embeddings for fast offline unit testing
    vecs = []
    for t in texts:
        low = t.lower()
        vecs.append(
            [
                float("signal" in low or "arjun" in low),
                float("hospital" in low or "secret" in low),
                float(len(t) % 10) / 10.0,
                1.0,
            ]
        )
    return vecs


def test_rag_project_isolation_and_chat_persistence():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg_a = client.post(
            "/api/auth/register",
            json={"name": "User A", "email": "raga@example.com", "password": "Password123"},
        )
        headers_a = {"Authorization": f"Bearer {reg_a.get_json()['token']}"}

        proj_a = client.post(
            "/api/projects",
            headers=headers_a,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Sci-Fi",
                "storyIdea": "Arjun receives a radio signal from 2036.",
            },
        ).get_json()["project"]["id"]

        proj_b = client.post(
            "/api/projects",
            headers=headers_a,
            json={
                "title": "HOSPITAL SECRET",
                "genre": "Thriller",
                "storyIdea": "Secret files inside an abandoned hospital.",
            },
        ).get_json()["project"]["id"]

        with patch.object(RAGService, "embed_texts", _fake_embed_texts):
            rag = RAGService(ephemeral=True)
            from app.models import Project

            p_a = db.session.get(Project, proj_a)
            p_b = db.session.get(Project, proj_b)
            assert rag.index_project(p_a) >= 1
            assert rag.index_project(p_b) >= 1

            # Querying Project A must NEVER return Project B's "abandoned hospital" text
            results_a = rag.query_project(proj_a, "hospital secret", top_k=5)
            assert all("abandoned hospital" not in doc.lower() for doc in results_a)
            assert any("the last signal" in doc.lower() for doc in results_a)

            with patch(
                "app.services.groq_service.GroqService.generate_text",
                return_value="The protagonist Arjun receives a signal from 2036.",
            ):
                chat_res = client.post(
                    f"/api/projects/{proj_a}/assistant/chat",
                    headers=headers_a,
                    json={"message": "Who is the protagonist?"},
                )

            assert chat_res.status_code == 200
            assert "Arjun" in chat_res.get_json()["reply"]["message"]

            hist_res = client.get(f"/api/projects/{proj_a}/chat", headers=headers_a)
            assert hist_res.status_code == 200
            assert len(hist_res.get_json()["messages"]) == 2

        db.session.remove()
        db.drop_all()
