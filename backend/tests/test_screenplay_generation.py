from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.extensions import db


SAMPLE_SCENES = {
    "scenes": [
        {
            "heading": "INT. RELAY STATION 9 - NIGHT",
            "intExt": "INT.",
            "location": "Relay Station 9",
            "timeOfDay": "NIGHT",
            "description": "Arjun intercepts a future radio transmission.",
            "mainAction": "Arjun adjusts the vacuum-tube receiver.",
            "characters": ["Arjun Verma", "Maya Lin"],
            "props": ["Shortwave receiver", "Logbook"],
            "costumes": ["Thermal jacket"],
            "specialRequirements": "Warm tube lighting",
            "estimatedDuration": 3.5,
            "content": "INT. RELAY STATION 9 - NIGHT\n\nARJUN adjusts the dial.\n\n                    MAYA (V.O.)\n          Do not touch the dial.",
        }
    ]
}


def test_generate_screenplay_and_refine_dialogue():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Writer", "email": "writer@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        proj_id = client.post(
            "/api/projects",
            headers=headers,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Sci-Fi Thriller",
                "storyIdea": "A radio engineer intercepts a future broadcast.",
            },
        ).get_json()["project"]["id"]

        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=SAMPLE_SCENES,
        ):
            gen_res = client.post(
                "/api/generate/screenplay",
                headers=headers,
                json={"projectId": proj_id, "batchSize": 1},
            )

        assert gen_res.status_code == 200
        data = gen_res.get_json()
        assert data["generatedCount"] == 1
        scene_id = data["screenplay"]["scenes"][0]["id"]
        assert data["screenplay"]["scenes"][0]["heading"] == "INT. RELAY STATION 9 - NIGHT"

        refined_payload = {
            "scenes": [
                {
                    **SAMPLE_SCENES["scenes"][0],
                    "content": "INT. RELAY STATION 9 - NIGHT\n\nTension rises.\n\n                    MAYA (V.O.)\n          Listen carefully, Arjun.",
                }
            ]
        }
        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=refined_payload,
        ):
            ref_res = client.post(
                "/api/generate/dialogue",
                headers=headers,
                json={"sceneId": scene_id, "mode": "more_suspenseful"},
            )
        assert ref_res.status_code == 200
        assert "Listen carefully, Arjun." in ref_res.get_json()["scene"]["content"]

        emotion_payload = {
            "overallThemeTone": "A tense build from isolation to urgent dread.",
            "emotionalArc": ["Isolation", "Suspense", "Panic"],
            "characterArcs": [
                {
                    "characterName": "Arjun Verma",
                    "coreEmotion": "Obsessive Suspense",
                    "actingStyle": "Restrained breathing, sharp eye focus on the dial.",
                }
            ],
            "sceneEmotions": [
                {
                    "sceneNumber": 1,
                    "heading": "INT. RELAY STATION 9 - NIGHT",
                    "dominantEmotion": "Suspense",
                    "secondaryEmotion": "Dread",
                    "intensity": 8,
                    "themeConnection": "Establishes the fear of an altered future.",
                    "directingNote": "Tight close-up on Arjun's trembling hand.",
                    "characterPerformances": [
                        {
                            "characterName": "Arjun Verma",
                            "emotion": "Suspense",
                            "dialogueCue": "Whispered, breathless.",
                            "actingDirection": "Freezes mid-reach near the receiver.",
                        }
                    ],
                }
            ],
        }
        with patch(
            "app.services.groq_service.GroqService.generate_json",
            return_value=emotion_payload,
        ):
            emo_res = client.post(
                "/api/generate/emotions",
                headers=headers,
                json={"projectId": proj_id},
            )
        assert emo_res.status_code == 200
        emo_data = emo_res.get_json()["emotionAnalysis"]
        assert emo_data["sceneEmotions"][0]["dominantEmotion"] == "Suspense"
        assert emo_data["sceneEmotions"][0]["intensity"] == 8

        db.session.remove()
        db.drop_all()
