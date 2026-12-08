from functools import wraps
from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from ..extensions import db
from ..models import Project, User


def generate_auth_token(user_id: int) -> str:
    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"])
    return serializer.dumps({"user_id": user_id}, salt="scriptoria-auth")


def verify_auth_token(token: str) -> int | None:
    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"])
    try:
        data = serializer.loads(
            token,
            salt="scriptoria-auth",
            max_age=current_app.config.get("TOKEN_EXPIRY_SECONDS", 604800),
        )
        return data.get("user_id")
    except (BadSignature, SignatureExpired):
        return None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required."}), 401
        token = auth_header.split(" ", 1)[1].strip()
        user_id = verify_auth_token(token)
        if not user_id:
            return jsonify({"error": "Invalid or expired token."}), 401
        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "User not found."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def get_owned_project_or_404(project_id: int) -> tuple[Project | None, tuple | None]:
    project = db.session.get(Project, project_id)
    if not project:
        return None, (jsonify({"error": "Project not found."}), 404)
    if project.user_id != g.current_user.id:
        return None, (jsonify({"error": "Unauthorized access to project."}), 403)
    return project, None
