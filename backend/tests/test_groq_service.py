from unittest.mock import MagicMock
import pytest
from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.services.groq_service import GroqService, GroqServiceError


def test_missing_api_key_raises_503():
    svc = GroqService(api_key="")
    assert svc.is_configured is False
    with pytest.raises(GroqServiceError) as exc_info:
        svc.generate_text("Hello")
    assert exc_info.value.status_code == 503

    placeholder_svc = GroqService(api_key="your_groq_api_key_here")
    assert placeholder_svc.is_configured is False


def test_model_selection():
    svc = GroqService(
        api_key="test-key",
        creative_model="llama-3.3-70b-versatile",
        fast_model="llama-3.1-8b-instant",
    )
    assert svc.select_model("creative") == "llama-3.3-70b-versatile"
    assert svc.select_model("fast") == "llama-3.1-8b-instant"


def test_parse_json_response_handles_fences_and_errors():
    raw = '```json\n{"logline": "A lone engineer hears tomorrow."}\n```'
    assert GroqService.parse_json_response(raw)["logline"] == "A lone engineer hears tomorrow."

    with pytest.raises(GroqServiceError):
        GroqService.parse_json_response("not valid json at all")


def test_generate_json_with_mock_client():
    svc = GroqService(api_key="test-key")
    mock_client = MagicMock()
    mock_choice = MagicMock()
    mock_choice.message.content = '{"title": "THE LAST SIGNAL"}'
    mock_client.chat.completions.create.return_value = MagicMock(choices=[mock_choice])
    svc._client = mock_client

    result = svc.generate_json("Return a title")
    assert result == {"title": "THE LAST SIGNAL"}
    mock_client.chat.completions.create.assert_called_once()


def test_ai_status_and_unconfigured_test_endpoint():
    app = create_app(TestConfig)
    app.config["GROQ_API_KEY"] = ""
    with app.app_context():
        db.create_all()
        client = app.test_client()

        reg = client.post(
            "/api/auth/register",
            json={"name": "Tester", "email": "tester@example.com", "password": "Password123"},
        )
        headers = {"Authorization": f"Bearer {reg.get_json()['token']}"}

        status_res = client.get("/api/ai/status", headers=headers)
        assert status_res.status_code == 200
        data = status_res.get_json()
        assert data["configured"] is False
        assert "creativeModel" in data
        assert "fastModel" in data

        test_res = client.post("/api/ai/test", headers=headers)
        assert test_res.status_code == 503
        assert test_res.get_json()["connected"] is False

        db.session.remove()
        db.drop_all()
