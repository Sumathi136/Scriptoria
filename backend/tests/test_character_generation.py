from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.extensions import db


SAMPLE_CHARACTERS = {
    "characters": [
        {
            "name": "Arjun Verma",
            "age": "28",
            "gender": "Male",
            "role": "Protagonist",
            "category": "Protagonist",
            "importance": "Lead",
            "appearance": "Lean build, weathered jacket.",
            "clothingStyle": "Thermal wear",
            "distinctiveFeatures": "Scar above left eyebrow",
            "personality": "Methodical, guarded",
            "strengths": "RF electronics mastery",
            "weaknesses": "Emotional isolation",
            "habits": "Taps Morse code",
            "fears": "Losing another loved one to silence",
            "background": "Former grid telemetry engineer",
            "familyBackground": "Father was a ham radio operator",
            "educationOrProfession": "Telecommunications Engineer",
            "motivation": "Uncover the truth behind the Collapse",
            "goals": "Transmit the counter-signal",
            "desires": "Reconnection",
            "internalConflict": "Survivor guilt",
            "externalConflict": "Evading Signal Enforcement",
            "initialState": "Cynical and isolated",
            "transformation": "Learns to trust Maya",
            "finalState": "Courageous catalyst",
            "relationships": "Maya Lin (Temporal Ally)",
        },
        {
            "name": "Director Marcus Vance",
            "age": "51",
            "gender": "Male",
            "role": "Antagonist",
            "category": "Antagonist",
            "importance": "High",
            "appearance": "Charcoal overcoat, silver-templed hair.",
            "personality": "Calculating, authoritarian",
            "background": "Architect of Signal Enforcement",
            "motivation": "Maintain informational order",
            "goals": "Silence Relay 9",
            "relationships": "Arjun Verma (Target)",
        },
    ]
}


def test_generate_and_regenerate_characters():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Director", "email": "cast@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        proj_id = client.post(
            "/api/projects",
            headers=headers,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Sci-Fi Thriller",
                "storyIdea": "A radio engineer receives a signal from the future.",
            },
        ).get_json()["project"]["id"]

        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=SAMPLE_CHARACTERS,
        ):
            gen_res = client.post(
                "/api/generate/characters",
                headers=headers,
                json={"projectId": proj_id, "roleCount": 2},
            )

        assert gen_res.status_code == 200
        data = gen_res.get_json()
        assert data["generatedCount"] == 2
        assert data["characters"][0]["name"] == "Arjun Verma"
        assert data["characters"][0]["fears"] == "Losing another loved one to silence"

        char_id = data["characters"][0]["id"]
        regen_payload = {
            "characters": [
                {
                    **SAMPLE_CHARACTERS["characters"][0],
                    "motivation": "Save Maya's timeline at all costs",
                }
            ]
        }
        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=regen_payload,
        ):
            regen_res = client.post(
                f"/api/generate/characters/{char_id}/regenerate",
                headers=headers,
                json={"instruction": "Heighten the stakes."},
            )
        assert regen_res.status_code == 200
        assert regen_res.get_json()["character"]["motivation"] == "Save Maya's timeline at all costs"

        db.session.remove()
        db.drop_all()
