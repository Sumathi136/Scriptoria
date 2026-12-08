from flask import Blueprint, jsonify
from ..services.groq_service import GroqService, GroqServiceError
from ..utils.auth import login_required

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.get("/status")
@login_required
def ai_status():
    service = GroqService()
    return (
        jsonify(
            {
                "configured": service.is_configured,
                "creativeModel": service.creative_model,
                "fastModel": service.fast_model,
            }
        ),
        200,
    )


@ai_bp.post("/test")
@login_required
def test_groq_connection():
    service = GroqService()
    try:
        available = service.list_available_models()
        return (
            jsonify(
                {
                    "connected": True,
                    "creativeModel": service.creative_model,
                    "creativeModelSupported": service.creative_model in available,
                    "fastModel": service.fast_model,
                    "fastModelSupported": service.fast_model in available,
                    "availableModelCount": len(available),
                }
            ),
            200,
        )
    except GroqServiceError as exc:
        return jsonify({"connected": False, "error": exc.message}), exc.status_code
