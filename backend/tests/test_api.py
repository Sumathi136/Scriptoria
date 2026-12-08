import pytest
from app import create_app
from app.config import TestConfig
from app.extensions import db


@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def register_and_login(client, name, email, password="Password123"):
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert res.status_code == 201
    token = res.get_json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"


def test_auth_flow(client):
    headers = register_and_login(client, "Arjun", "arjun@example.com")
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.get_json()["user"]["email"] == "arjun@example.com"

    dup_res = client.post(
        "/api/auth/register",
        json={"name": "Arjun", "email": "arjun@example.com", "password": "Password123"},
    )
    assert dup_res.status_code == 409

    login_res = client.post(
        "/api/auth/login",
        json={"email": "arjun@example.com", "password": "Password123"},
    )
    assert login_res.status_code == 200
    assert "token" in login_res.get_json()

    # Forgot & Reset Password flow
    forgot_res = client.post("/api/auth/forgot-password", json={"email": "arjun@example.com"})
    assert forgot_res.status_code == 200
    reset_code = forgot_res.get_json()["resetCode"]

    reset_res = client.post(
        "/api/auth/reset-password",
        json={"resetCode": reset_code, "newPassword": "NewPassword123"},
    )
    assert reset_res.status_code == 200

    relogin_res = client.post(
        "/api/auth/login",
        json={"email": "arjun@example.com", "password": "NewPassword123"},
    )
    assert relogin_res.status_code == 200


def test_project_crud_and_isolation(client):
    headers_a = register_and_login(client, "User A", "a@example.com")
    headers_b = register_and_login(client, "User B", "b@example.com")

    create_res = client.post(
        "/api/projects",
        headers=headers_a,
        json={
            "title": "THE LAST SIGNAL",
            "genre": "Science Fiction Thriller",
            "language": "English",
            "duration": 120,
            "storyIdea": "A young radio engineer receives a signal from ten years in the future.",
        },
    )
    assert create_res.status_code == 201
    project_id = create_res.get_json()["project"]["id"]

    # User B cannot access User A's project
    forbidden_res = client.get(f"/api/projects/{project_id}", headers=headers_b)
    assert forbidden_res.status_code == 403

    # User A can list and update
    list_res = client.get("/api/projects", headers=headers_a)
    assert len(list_res.get_json()["projects"]) == 1

    upd_res = client.put(
        f"/api/projects/{project_id}",
        headers=headers_a,
        json={"status": "Story Approved"},
    )
    assert upd_res.status_code == 200
    assert upd_res.get_json()["project"]["status"] == "Story Approved"


def test_story_character_scene_production_crud(client):
    headers = register_and_login(client, "Filmmaker", "film@example.com")
    proj_id = client.post(
        "/api/projects",
        headers=headers,
        json={
            "title": "THE LAST SIGNAL",
            "genre": "Sci-Fi",
            "storyIdea": "A radio engineer intercepts a future broadcast.",
        },
    ).get_json()["project"]["id"]

    # Story upsert
    story_res = client.put(
        f"/api/projects/{proj_id}/story",
        headers=headers,
        json={"logline": "A lone engineer decodes a warning from 2036.", "approved": True},
    )
    assert story_res.status_code == 200
    assert story_res.get_json()["story"]["approved"] is True

    # Character CRUD
    char_res = client.post(
        f"/api/projects/{proj_id}/characters",
        headers=headers,
        json={"name": "Arjun Verma", "age": "28", "role": "Protagonist"},
    )
    assert char_res.status_code == 201
    char_id = char_res.get_json()["character"]["id"]

    # Scene CRUD
    scene_res = client.post(
        f"/api/projects/{proj_id}/scenes",
        headers=headers,
        json={
            "heading": "INT. RELAY STATION 9 - NIGHT",
            "location": "Relay Station 9",
            "timeOfDay": "NIGHT",
        },
    )
    assert scene_res.status_code == 201
    scene_id = scene_res.get_json()["scene"]["id"]

    # Production Plan upsert
    prod_res = client.put(
        f"/api/projects/{proj_id}/production",
        headers=headers,
        json={"currency": "USD", "estimatedBudget": 120000, "productionDays": 12},
    )
    assert prod_res.status_code == 200
    assert prod_res.get_json()["productionPlan"]["estimatedBudget"] == 120000

    # Delete scene & character
    assert client.delete(f"/api/scenes/{scene_id}", headers=headers).status_code == 200
    assert client.delete(f"/api/characters/{char_id}", headers=headers).status_code == 200
