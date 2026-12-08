from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.extensions import db


SAMPLE_AI_STORY = {
    "suggestedTitles": ["THE LAST SIGNAL", "FREQUENCY 2036"],
    "coreConcept": "An engineer intercepts a temporal radio signal.",
    "centralTheme": "Connection across time.",
    "logline": "A lone radio engineer receives a warning from ten years in the future.",
    "shortSynopsis": "Arjun intercepts Maya's 2036 broadcast.",
    "detailedSynopsis": "Full three-act synopsis of The Last Signal.",
    "structure": {
        "opening": "Quiet mountain relay station.",
        "protagonistIntro": "Arjun tunes analog receivers.",
        "incitingIncident": "A 2036 carrier wave breaks through.",
        "risingAction": "Predictions come true.",
        "majorConflict": "Signal Enforcement hunts Arjun.",
        "midpoint": "Mentor betrayal uncovered.",
        "crisis": "Power core destroyed.",
        "climax": "Storm transmission succeeds.",
        "resolution": "Networks flicker back to life.",
    },
    "outline": ["1. Relay 9", "2. First Contact", "3. Final Transmission"],
    "mainConflict": "Man vs. Authoritarian Control",
    "secondaryConflicts": "Survivor guilt",
    "themes": "Truth and hope",
    "emotionalTone": "Dark and mysterious",
    "narrativeStyle": "Grounded sci-fi thriller",
    "suggestedEnding": "Hopeful dawn broadcast.",
}


def test_generate_story_persists_to_sqlite():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Director", "email": "dir@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        proj_res = client.post(
            "/api/projects",
            headers=headers,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Science Fiction Thriller",
                "storyIdea": "A radio engineer hears a transmission from 10 years in the future.",
            },
        )
        project_id = proj_res.get_json()["project"]["id"]

        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=SAMPLE_AI_STORY,
        ):
            gen_res = client.post(
                "/api/generate/story",
                headers=headers,
                json={"projectId": project_id, "action": "generate"},
            )

        assert gen_res.status_code == 200
        data = gen_res.get_json()
        assert data["story"]["logline"] == SAMPLE_AI_STORY["logline"]
        assert data["story"]["structure"]["climax"] == "Storm transmission succeeds."
        assert data["story"]["suggestedTitles"] == ["THE LAST SIGNAL", "FREQUENCY 2036"]

        # Verify persisted in SQLite via GET /api/projects/<id>/story
        get_res = client.get(f"/api/projects/{project_id}/story", headers=headers)
        assert get_res.status_code == 200
        assert get_res.get_json()["story"]["logline"] == SAMPLE_AI_STORY["logline"]

        db.session.remove()
        db.drop_all()
