from flask import Blueprint, g, jsonify, request
from ..extensions import db
from ..models import Project
from ..utils.auth import get_owned_project_or_404, login_required

project_bp = Blueprint("projects", __name__, url_prefix="/api/projects")


@project_bp.get("")
@login_required
def list_projects():
    projects = (
        Project.query.filter_by(user_id=g.current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return jsonify({"projects": [p.to_dict() for p in projects]}), 200


@project_bp.post("")
@login_required
def create_project():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    genre = (data.get("genre") or "").strip()
    story_idea = (data.get("storyIdea") or data.get("story_idea") or "").strip()

    if not title or not genre or not story_idea:
        return jsonify({"error": "Title, genre, and storyIdea are required."}), 400

    project = Project(
        user_id=g.current_user.id,
        title=title,
        genre=genre,
        language=data.get("language", "English"),
        duration=int(data.get("duration", 120)),
        target_audience=data.get("targetAudience", "General"),
        story_idea=story_idea,
        tone=data.get("tone", "Dramatic"),
        additional_instructions=data.get("additionalInstructions", ""),
        status=data.get("status", "Concept"),
    )
    db.session.add(project)
    db.session.commit()
    return jsonify({"project": project.to_dict(include_relations=True)}), 201


@project_bp.get("/<int:project_id>")
@login_required
def get_project(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify({"project": project.to_dict(include_relations=True)}), 200


@project_bp.put("/<int:project_id>")
@login_required
def update_project(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    for field, attr in [
        ("title", "title"),
        ("genre", "genre"),
        ("language", "language"),
        ("targetAudience", "target_audience"),
        ("storyIdea", "story_idea"),
        ("tone", "tone"),
        ("additionalInstructions", "additional_instructions"),
        ("status", "status"),
    ]:
        if field in data and data[field] is not None:
            setattr(project, attr, data[field])

    if "duration" in data and data["duration"] is not None:
        project.duration = int(data["duration"])

    db.session.commit()
    return jsonify({"project": project.to_dict(include_relations=True)}), 200


@project_bp.delete("/<int:project_id>")
@login_required
def delete_project(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    db.session.delete(project)
    db.session.commit()
    return jsonify({"message": "Project deleted."}), 200
