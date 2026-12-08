from flask import Flask, jsonify
from .config import Config
from .extensions import cors, db
from .routes.ai_routes import ai_bp
from .routes.auth_routes import auth_bp
from .routes.export_routes import export_bp
from .routes.generation_routes import generation_bp
from .routes.rag_routes import rag_bp
from .routes.module_routes import module_bp
from .routes.project_routes import project_bp


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(project_bp)
    app.register_blueprint(module_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(generation_bp)
    app.register_blueprint(rag_bp)
    app.register_blueprint(export_bp)

    @app.get("/")
    def index():
        return jsonify({
            "service": "SCRIPTORIA Backend API",
            "status": "running",
            "health": "/api/health",
        }), 200

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "scriptoria-backend"}), 200

    with app.app_context():
        db.create_all()

    return app
