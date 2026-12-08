from flask import Blueprint, current_app, jsonify, request
from ..extensions import db
from ..models import ChatHistory
from ..services.groq_service import GroqService, GroqServiceError
from ..services.rag_service import RAGService
from ..utils.auth import get_owned_project_or_404, login_required

rag_bp = Blueprint("rag", __name__, url_prefix="/api/projects")


def _get_rag_service() -> RAGService:
    ephemeral = bool(current_app.config.get("TESTING", False))
    return RAGService(ephemeral=ephemeral)


@rag_bp.post("/<int:project_id>/assistant/index")
@login_required
def index_project_embeddings(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err

    rag = _get_rag_service()
    count = rag.index_project(project)
    return jsonify({"indexedChunks": count, "projectId": project.id}), 200


@rag_bp.post("/<int:project_id>/assistant/chat")
@login_required
def chat_with_assistant(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message is required."}), 400

    rag = _get_rag_service()
    # Ensure project is indexed before querying
    contexts = rag.query_project(project.id, message, top_k=5)
    if not contexts:
        rag.index_project(project)
        contexts = rag.query_project(project.id, message, top_k=5)

    context_block = "\n\n---\n\n".join(contexts) if contexts else "No project documents available yet."

    system_prompt = (
        "You are Scriptoria's AI Story Assistant for a specific film project. "
        "Answer the filmmaker's question using ONLY the retrieved project context below. "
        "If the context does not contain enough information, clearly state what is missing "
        "instead of inventing facts about the screenplay or characters. "
        "Always respond in the same language (or script, such as English, Telugu, Hindi, Tenglish, or Hinglish) "
        "that the filmmaker used in their question."
    )
    user_prompt = (
        f"PROJECT TITLE: {project.title}\n\n"
        f"RETRIEVED PROJECT CONTEXT:\n{context_block}\n\n"
        f"FILMMAKER QUESTION:\n{message}"
    )

    groq = GroqService()
    try:
        reply_text = groq.generate_text(
            prompt=user_prompt,
            system_prompt=system_prompt,
            mode="creative",
            temperature=0.4,
            max_tokens=1200,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    user_entry = ChatHistory(project_id=project.id, role="user", message=message)
    assistant_entry = ChatHistory(project_id=project.id, role="assistant", message=reply_text)
    db.session.add(user_entry)
    db.session.add(assistant_entry)
    db.session.commit()

    return (
        jsonify(
            {
                "reply": assistant_entry.to_dict(),
                "retrievedChunks": len(contexts),
            }
        ),
        200,
    )
