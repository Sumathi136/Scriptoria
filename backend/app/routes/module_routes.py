from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import (
    Character,
    ChatHistory,
    ProductionPlan,
    Scene,
    Screenplay,
    ShootingSchedule,
    Story,
)
from ..utils.auth import get_owned_project_or_404, login_required

module_bp = Blueprint("modules", __name__, url_prefix="/api")


# --- STORY CRUD ---
@module_bp.get("/projects/<int:project_id>/story")
@login_required
def get_story(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify({"story": project.story.to_dict() if project.story else None}), 200


@module_bp.put("/projects/<int:project_id>/story")
@login_required
def upsert_story(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    data = request.get_json(silent=True) or {}
    story = project.story
    if not story:
        story = Story(project_id=project.id)
        db.session.add(story)

    story.logline = data.get("logline", story.logline)
    story.synopsis = data.get("shortSynopsis", data.get("synopsis", story.synopsis))
    story.detailed_synopsis = data.get("detailedSynopsis", story.detailed_synopsis)
    if "outline" in data:
        story.outline = str(data["outline"])
    story.full_story = data.get("fullStory", story.full_story)
    if "structure" in data:
        story.structure_json = data["structure"]
    meta = dict(story.metadata_json or {})
    if "metadata" in data and isinstance(data["metadata"], dict):
        meta.update(data["metadata"])
    for meta_key in [
        "suggestedTitles",
        "coreConcept",
        "centralTheme",
        "mainConflict",
        "secondaryConflicts",
        "themes",
        "emotionalTone",
        "narrativeStyle",
        "suggestedEnding",
    ]:
        if meta_key in data:
            meta[meta_key] = data[meta_key]
    if "outline" in data and isinstance(data["outline"], list):
        meta["outlineList"] = data["outline"]
    story.metadata_json = meta
    if "approved" in data:
        story.approved = bool(data["approved"])

    db.session.commit()
    return jsonify({"story": story.to_dict()}), 200


# --- CHARACTERS CRUD ---
@module_bp.get("/projects/<int:project_id>/characters")
@login_required
def list_characters(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify({"characters": [c.to_dict() for c in project.characters]}), 200


@module_bp.post("/projects/<int:project_id>/characters")
@login_required
def create_character(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Character name is required."}), 400

    char = Character(
        project_id=project.id,
        name=name,
        age=str(data.get("age", "")),
        gender=data.get("gender", ""),
        role=data.get("role", "Supporting"),
        category=data.get("category", "Supporting"),
        appearance=data.get("appearance", ""),
        personality=data.get("personality", ""),
        background=data.get("background", ""),
        motivation=data.get("motivation", ""),
        goals=data.get("goals", ""),
        relationships=data.get("relationships", ""),
        details_json=data.get("details", {}),
    )
    db.session.add(char)
    db.session.commit()
    return jsonify({"character": char.to_dict()}), 201


@module_bp.put("/characters/<int:character_id>")
@login_required
def update_character(character_id):
    char = db.session.get(Character, character_id)
    if not char:
        return jsonify({"error": "Character not found."}), 404
    _, err = get_owned_project_or_404(char.project_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    for field in [
        "name",
        "age",
        "gender",
        "role",
        "category",
        "appearance",
        "personality",
        "background",
        "motivation",
        "goals",
        "relationships",
    ]:
        if field in data and data[field] is not None:
            setattr(char, field, str(data[field]))
    if "details" in data:
        char.details_json = data["details"]
    db.session.commit()
    return jsonify({"character": char.to_dict()}), 200


@module_bp.delete("/characters/<int:character_id>")
@login_required
def delete_character(character_id):
    char = db.session.get(Character, character_id)
    if not char:
        return jsonify({"error": "Character not found."}), 404
    _, err = get_owned_project_or_404(char.project_id)
    if err:
        return err
    db.session.delete(char)
    db.session.commit()
    return jsonify({"message": "Character deleted."}), 200


# --- SCREENPLAY & SCENES CRUD ---
@module_bp.get("/projects/<int:project_id>/screenplay")
@login_required
def get_screenplay(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify(
        {"screenplay": project.screenplay.to_dict(include_scenes=True) if project.screenplay else None}
    ), 200


@module_bp.post("/projects/<int:project_id>/scenes")
@login_required
def create_scene(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    data = request.get_json(silent=True) or {}

    screenplay = project.screenplay
    if not screenplay:
        screenplay = Screenplay(project_id=project.id, title=project.title)
        db.session.add(screenplay)
        db.session.flush()

    next_num = len(screenplay.scenes) + 1
    scene = Scene(
        screenplay_id=screenplay.id,
        scene_number=int(data.get("sceneNumber", next_num)),
        heading=data.get("heading", "INT. LOCATION - DAY"),
        int_ext=data.get("intExt", "INT."),
        location=data.get("location", ""),
        time_of_day=data.get("timeOfDay", "DAY"),
        description=data.get("description", ""),
        main_action=data.get("mainAction", ""),
        characters_json=data.get("characters", []),
        props_json=data.get("props", []),
        costumes_json=data.get("costumes", []),
        special_requirements=data.get("specialRequirements", ""),
        estimated_duration=float(data.get("estimatedDuration", 2.0)),
        content=data.get("content", ""),
    )
    db.session.add(scene)
    db.session.commit()
    return jsonify({"scene": scene.to_dict(include_dialogues=True)}), 201


@module_bp.put("/scenes/<int:scene_id>")
@login_required
def update_scene(scene_id):
    scene = db.session.get(Scene, scene_id)
    if not scene:
        return jsonify({"error": "Scene not found."}), 404
    _, err = get_owned_project_or_404(scene.screenplay.project_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    for field, attr in [
        ("heading", "heading"),
        ("intExt", "int_ext"),
        ("location", "location"),
        ("timeOfDay", "time_of_day"),
        ("description", "description"),
        ("mainAction", "main_action"),
        ("specialRequirements", "special_requirements"),
        ("content", "content"),
    ]:
        if field in data:
            setattr(scene, attr, data[field])

    if "sceneNumber" in data:
        scene.scene_number = int(data["sceneNumber"])
    if "estimatedDuration" in data:
        scene.estimated_duration = float(data["estimatedDuration"])
    if "characters" in data:
        scene.characters_json = data["characters"]
    if "props" in data:
        scene.props_json = data["props"]
    if "costumes" in data:
        scene.costumes_json = data["costumes"]
    if "needsReview" in data:
        scene.needs_review = bool(data["needsReview"])

    db.session.commit()
    return jsonify({"scene": scene.to_dict(include_dialogues=True)}), 200


@module_bp.delete("/scenes/<int:scene_id>")
@login_required
def delete_scene(scene_id):
    scene = db.session.get(Scene, scene_id)
    if not scene:
        return jsonify({"error": "Scene not found."}), 404
    _, err = get_owned_project_or_404(scene.screenplay.project_id)
    if err:
        return err
    db.session.delete(scene)
    db.session.commit()
    return jsonify({"message": "Scene deleted."}), 200


# --- PRODUCTION PLAN & SCHEDULE ---
@module_bp.get("/projects/<int:project_id>/production")
@login_required
def get_production(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify(
        {
            "productionPlan": project.production_plan.to_dict()
            if project.production_plan
            else None,
            "shootingSchedule": [s.to_dict() for s in project.shooting_schedules],
        }
    ), 200


@module_bp.put("/projects/<int:project_id>/production")
@login_required
def upsert_production(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    data = request.get_json(silent=True) or {}
    plan = project.production_plan
    if not plan:
        plan = ProductionPlan(project_id=project.id)
        db.session.add(plan)

    for field, attr in [
        ("estimatedBudget", "estimated_budget"),
        ("currency", "currency"),
        ("productionDays", "production_days"),
        ("castRequirements", "cast_requirements"),
        ("locationRequirements", "location_requirements"),
        ("propsRequirements", "props_requirements"),
        ("costumeRequirements", "costume_requirements"),
        ("equipmentRequirements", "equipment_requirements"),
        ("specialRequirements", "special_requirements"),
        ("budgetItems", "budget_items_json"),
        ("productionNotes", "production_notes"),
        ("approved", "approved"),
    ]:
        if field in data:
            setattr(plan, attr, data[field])

    db.session.commit()
    return jsonify({"productionPlan": plan.to_dict()}), 200


@module_bp.put("/projects/<int:project_id>/schedule")
@login_required
def replace_schedule(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    data = request.get_json(silent=True) or {}
    items = data if isinstance(data, list) else (data.get("shootingSchedule") or [])
    ShootingSchedule.query.filter_by(project_id=project.id).delete()
    for idx, row in enumerate(items):
        db.session.add(
            ShootingSchedule(
                project_id=project.id,
                shooting_day=int(row.get("shootingDay", row.get("day", idx + 1))),
                scenes=row.get("scenes", []),
                location=row.get("location", "Location TBD"),
                cast_required=row.get("castRequired", row.get("cast", [])),
                estimated_duration=row.get("estimatedDuration", row.get("duration", "8 hrs")),
                notes=row.get("notes", ""),
            )
        )
    db.session.commit()
    return jsonify({"shootingSchedule": [s.to_dict() for s in project.shooting_schedules]}), 200


@module_bp.get("/projects/<int:project_id>/chat")
@login_required
def get_chat_history(project_id):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err
    return jsonify({"messages": [m.to_dict() for m in project.chat_history]}), 200
