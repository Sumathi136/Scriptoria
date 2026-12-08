import re
from flask import Blueprint, current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from ..extensions import db
from ..models import User
from ..services.email_service import is_valid_email_domain, send_email_if_configured
from ..utils.auth import generate_auth_token, login_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        return jsonify({"error": "Please enter a valid name and email address."}), 400

    if not current_app.config.get("TESTING") and not is_valid_email_domain(email):
        return jsonify({"error": "Email domain does not appear to exist."}), 400

    if not re.match(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$", password):
        return (
            jsonify(
                {
                    "error": "Password must be at least 8 characters with uppercase, lowercase, and a number."
                }
            ),
            400,
        )

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(name=name, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = generate_auth_token(user.id)
    return jsonify({"user": user.to_dict(), "token": token}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = generate_auth_token(user.id)
    send_email_if_configured(
        user.email,
        "Scriptoria Studio — New Sign-In",
        f"Hi {user.name},\n\nYou just signed in to your Scriptoria Studio account.",
    )
    return jsonify({"user": user.to_dict(), "token": token}), 200


@auth_bp.get("/me")
@login_required
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.put("/me")
@login_required
def update_me():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    new_password = data.get("newPassword") or ""

    if name:
        g.current_user.name = name
    if new_password:
        if len(new_password) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        g.current_user.set_password(new_password)

    db.session.commit()
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email:
        return jsonify({"error": "Email is required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"error": "No account found with that email."}), 404

    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"])
    reset_code = serializer.dumps({"user_id": user.id, "email": email}, salt="scriptoria-reset")
    sent = send_email_if_configured(
        user.email,
        "Scriptoria Studio — Password Reset Code",
        f"Hi {user.name},\n\nYour Scriptoria password reset code is:\n\n{reset_code}\n\nThis code expires in 15 minutes.",
    )
    return (
        jsonify(
            {
                "message": "Password reset code sent to your email."
                if sent
                else "Password reset code generated (configure SMTP in backend/.env to email it).",
                **({} if sent else {"resetCode": reset_code}),
            }
        ),
        200,
    )


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    reset_code = (data.get("resetCode") or "").strip()
    new_password = data.get("newPassword") or ""

    if not reset_code or len(new_password) < 6:
        return jsonify({"error": "Valid resetCode and newPassword (min 6 chars) are required."}), 400

    serializer = URLSafeTimedSerializer(current_app.config["SECRET_KEY"])
    try:
        payload = serializer.loads(reset_code, salt="scriptoria-reset", max_age=900)
    except (BadSignature, SignatureExpired):
        return jsonify({"error": "Invalid or expired reset code."}), 400

    user = db.session.get(User, payload.get("user_id"))
    if not user:
        return jsonify({"error": "User not found."}), 404

    user.set_password(new_password)
    db.session.commit()
    return jsonify({"message": "Password updated successfully. You can now sign in."}), 200
