from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.extensions import db


def test_generate_production_schedule_and_budget():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Producer", "email": "prod@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        proj_id = client.post(
            "/api/projects",
            headers=headers,
            json={
                "title": "THE LAST SIGNAL",
                "genre": "Sci-Fi Thriller",
                "storyIdea": "A radio engineer receives a signal from 2036.",
            },
        ).get_json()["project"]["id"]

        prod_payload = {
            "castRequirements": [
                {"characterName": "Arjun Verma", "role": "Protagonist", "sceneCount": 2, "sceneRefs": "1, 2", "estimatedAppearances": "Lead"}
            ],
            "locationRequirements": [
                {"name": "Relay Station 9", "scenes": "1", "intExt": "INT.", "dayNight": "NIGHT", "notes": "Tube lighting"}
            ],
            "propsRequirements": ["Shortwave receiver"],
            "costumeRequirements": ["Thermal jacket"],
            "equipmentRequirements": ["Anamorphic prime lenses"],
            "specialRequirements": ["Rain rig"],
            "productionNotes": "Shoot all Relay 9 interiors together.",
        }
        with patch("app.services.groq_service.GroqService.generate_json", return_value=prod_payload):
            res_prod = client.post("/api/generate/production", headers=headers, json={"projectId": proj_id})
        assert res_prod.status_code == 200
        assert res_prod.get_json()["productionPlan"]["propsRequirements"] == ["Shortwave receiver"]

        sched_payload = {
            "schedule": [
                {"day": 1, "scenes": ["Scene 1"], "location": "Relay Station 9", "cast": ["Arjun Verma"], "duration": "8 hrs", "notes": "AI Proposal"}
            ]
        }
        with patch("app.services.groq_service.GroqService.generate_json", return_value=sched_payload):
            res_sched = client.post("/api/generate/schedule", headers=headers, json={"projectId": proj_id})
        assert res_sched.status_code == 200
        assert len(res_sched.get_json()["shootingSchedule"]) == 1

        budget_payload = {
            "items": [
                {"category": "Cast", "description": "Lead cast", "amount": 15000, "isAssumption": True},
                {"category": "Crew", "description": "Core crew", "amount": 20000, "isAssumption": True},
            ]
        }
        with patch("app.services.groq_service.GroqService.generate_json", return_value=budget_payload):
            res_budget = client.post(
                "/api/generate/budget",
                headers=headers,
                json={"projectId": proj_id, "currency": "USD", "productionDays": 10},
            )
        assert res_budget.status_code == 200
        assert res_budget.get_json()["productionPlan"]["estimatedBudget"] == 35000.0

        db.session.remove()
        db.drop_all()
