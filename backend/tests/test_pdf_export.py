from app import create_app
from app.config import TestConfig
from app.extensions import db


def test_export_all_seven_pdfs():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Director", "email": "pdf@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        proj_id = client.post(
            "/api/projects",
            headers=headers,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Science Fiction Thriller",
                "storyIdea": "A radio engineer receives a signal from 2036.",
            },
        ).get_json()["project"]["id"]

        client.put(
            f"/api/projects/{proj_id}/story",
            headers=headers,
            json={"logline": "A lone engineer decodes a warning from 2036.", "approved": True},
        )
        client.post(
            f"/api/projects/{proj_id}/characters",
            headers=headers,
            json={"name": "Arjun Verma", "age": "28", "role": "Protagonist"},
        )
        client.post(
            f"/api/projects/{proj_id}/scenes",
            headers=headers,
            json={
                "heading": "INT. RELAY STATION 9 - NIGHT",
                "content": "INT. RELAY STATION 9 - NIGHT\n\nARJUN listens.",
            },
        )
        client.put(
            f"/api/projects/{proj_id}/production",
            headers=headers,
            json={
                "currency": "USD",
                "estimatedBudget": 15000,
                "propsRequirements": ["Shortwave receiver"],
                "budgetItems": [
                    {"category": "Cast", "description": "Lead", "amount": 15000, "isAssumption": True}
                ],
            },
        )
        client.put(
            f"/api/projects/{proj_id}/schedule",
            headers=headers,
            json=[
                {"day": 1, "scenes": ["Scene 1"], "location": "Relay 9", "duration": "8 hrs"}
            ],
        )

        for doc_type in ["story", "characters", "screenplay", "scenes", "production", "schedule", "budget"]:
            res = client.get(f"/api/projects/{proj_id}/export/{doc_type}", headers=headers)
            assert res.status_code == 200
            assert res.mimetype == "application/pdf"
            assert res.data.startswith(b"%PDF-")

        bad_res = client.get(f"/api/projects/{proj_id}/export/invalid_type", headers=headers)
        assert bad_res.status_code == 400

        db.session.remove()
        db.drop_all()
