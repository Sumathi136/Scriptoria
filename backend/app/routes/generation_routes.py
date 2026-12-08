import json
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Character, ProductionPlan, Scene, Screenplay, ShootingSchedule, Story
from ..services.character_service import CharacterService
from ..services.groq_service import GroqServiceError
from ..services.production_service import ProductionService
from ..services.screenplay_service import ScreenplayService
from ..services.story_service import StoryService
from ..utils.auth import get_owned_project_or_404, login_required

generation_bp = Blueprint("generation", __name__, url_prefix="/api/generate")


@generation_bp.post("/story")
@login_required
def generate_story_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400

    try:
        project_id_int = int(project_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid projectId."}), 400

    project, err = get_owned_project_or_404(project_id_int)
    if err:
        return err

    story_idea = (data.get("storyIdea") or project.story_idea or "").strip()
    if not story_idea:
        return jsonify({"error": "Story idea is required to generate a story."}), 400

    genre = (data.get("genre") or project.genre).strip()
    tone = (data.get("tone") or project.tone).strip()
    language = (data.get("language") or project.language).strip()
    action = (data.get("action") or "generate").strip()
    custom_instruction = (data.get("customInstruction") or "").strip()

    # Keep project inputs synchronized if edited (preserve project.language as base language)
    project.story_idea = story_idea
    project.genre = genre
    project.tone = tone

    existing_story_dict = project.story.to_dict() if project.story else None

    service = StoryService()
    try:
        generated = service.generate_story(
            title=project.title,
            genre=genre,
            language=language,
            duration=project.duration,
            target_audience=project.target_audience or "General",
            tone=tone,
            story_idea=story_idea,
            additional_instructions=project.additional_instructions or "",
            action=action,
            existing_story=existing_story_dict,
            custom_instruction=custom_instruction,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    story = project.story
    if not story:
        story = Story(project_id=project.id)
        db.session.add(story)

    story.logline = generated["logline"]
    story.synopsis = generated["shortSynopsis"]
    story.detailed_synopsis = generated["detailedSynopsis"]
    story.outline = json.dumps(generated["outline"])
    story.full_story = generated["detailedSynopsis"]
    story.structure_json = generated["structure"]
    story.metadata_json = {
        "suggestedTitles": generated["suggestedTitles"],
        "coreConcept": generated["coreConcept"],
        "centralTheme": generated["centralTheme"],
        "mainConflict": generated["mainConflict"],
        "secondaryConflicts": generated["secondaryConflicts"],
        "themes": generated["themes"],
        "emotionalTone": generated["emotionalTone"],
        "narrativeStyle": generated["narrativeStyle"],
        "suggestedEnding": generated["suggestedEnding"],
        "outlineList": generated["outline"],
    }
    story.approved = False
    project.status = "In Development"

    db.session.commit()
    return jsonify({"story": story.to_dict(), "project": project.to_dict()}), 200


@generation_bp.post("/characters")
@login_required
def generate_characters_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    try:
        project_id_int = int(project_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid projectId."}), 400

    project, err = get_owned_project_or_404(project_id_int)
    if err:
        return err

    role_count = max(1, min(10, int(data.get("roleCount", 4))))
    focus_notes = (data.get("focusNotes") or "").strip()
    language = (data.get("language") or project.language).strip()
    replace_existing = bool(data.get("replaceExisting", False))

    story_context = project.story_idea
    if project.story:
        story_context = (
            f"Logline: {project.story.logline}\n"
            f"Synopsis: {project.story.detailed_synopsis or project.story.synopsis}"
        )

    existing_names = [] if replace_existing else [c.name for c in project.characters]
    service = CharacterService()
    try:
        generated_list = service.generate_characters(
            title=project.title,
            genre=project.genre,
            language=language,
            tone=project.tone,
            story_context=story_context,
            role_count=role_count,
            focus_notes=focus_notes,
            existing_names=existing_names,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    if replace_existing:
        Character.query.filter_by(project_id=project.id).delete()

    created_chars = []
    for item in generated_list:
        char = Character(
            project_id=project.id,
            name=item["name"],
            age=item["age"],
            gender=item["gender"],
            role=item["role"],
            category=item["category"],
            appearance=item["appearance"],
            personality=item["personality"],
            background=item["background"],
            motivation=item["motivation"],
            goals=item["goals"],
            relationships=item["relationships"],
            details_json=item["details"],
        )
        db.session.add(char)
        created_chars.append(char)

    db.session.commit()
    return (
        jsonify(
            {
                "generatedCount": len(created_chars),
                "characters": [c.to_dict() for c in project.characters],
            }
        ),
        200,
    )


@generation_bp.post("/characters/<int:character_id>/regenerate")
@login_required
def regenerate_character_endpoint(character_id):
    char = db.session.get(Character, character_id)
    if not char:
        return jsonify({"error": "Character not found."}), 404
    project, err = get_owned_project_or_404(char.project_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    instruction = (data.get("instruction") or "").strip()
    language = (data.get("language") or project.language or "English").strip()

    story_context = project.story_idea
    if project.story:
        story_context = f"Logline: {project.story.logline}\nSynopsis: {project.story.synopsis}"

    service = CharacterService()
    try:
        updated = service.regenerate_character(
            title=project.title,
            genre=project.genre,
            language=language,
            story_context=story_context,
            target_character=char.to_dict(),
            instruction=instruction,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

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
        setattr(char, field, updated[field])
    char.details_json = updated["details"]
    db.session.commit()

    return jsonify({"character": char.to_dict()}), 200


@generation_bp.post("/screenplay")
@generation_bp.post("/scenes")
@login_required
def generate_screenplay_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    try:
        project_id_int = int(project_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid projectId."}), 400

    project, err = get_owned_project_or_404(project_id_int)
    if err:
        return err

    batch_size = max(1, min(5, int(data.get("batchSize", 3))))
    format_style = (data.get("format") or "Feature Film").strip()
    language = (data.get("language") or project.language).strip()
    instructions = (data.get("instructions") or "").strip()
    replace_existing = bool(data.get("replaceExisting", False))

    story_context = project.story_idea
    if project.story:
        story_context = (
            f"Logline: {project.story.logline}\n"
            f"Synopsis: {project.story.detailed_synopsis or project.story.synopsis}"
        )

    characters_context = "\n".join(
        f"- {c.name} ({c.age}, {c.role}): {c.personality}. Motivation: {c.motivation}"
        for c in project.characters
    ) or "No character profiles defined yet."

    screenplay = project.screenplay
    if not screenplay:
        screenplay = Screenplay(project_id=project.id, title=project.title)
        db.session.add(screenplay)
        db.session.flush()

    if replace_existing:
        Scene.query.filter_by(screenplay_id=screenplay.id).delete()
        db.session.flush()

    previous_headings = [s.heading for s in screenplay.scenes]

    service = ScreenplayService()
    try:
        generated_scenes = service.generate_scenes_batch(
            title=project.title,
            genre=project.genre,
            language=language,
            tone=project.tone,
            duration=project.duration,
            story_context=story_context,
            characters_context=characters_context,
            previous_headings=previous_headings,
            batch_size=batch_size,
            format_style=format_style,
            instructions=instructions,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    start_num = len(screenplay.scenes) + 1
    for idx, item in enumerate(generated_scenes):
        scene = Scene(
            screenplay_id=screenplay.id,
            scene_number=start_num + idx,
            heading=item["heading"],
            int_ext=item["intExt"],
            location=item["location"],
            time_of_day=item["timeOfDay"],
            description=item["description"],
            main_action=item["mainAction"],
            characters_json=item["characters"],
            props_json=item["props"],
            costumes_json=item["costumes"],
            special_requirements=item["specialRequirements"],
            estimated_duration=item["estimatedDuration"],
            content=item["content"],
            needs_review=False,
        )
        db.session.add(scene)

    project.status = "Screenplay Draft"
    db.session.commit()
    return (
        jsonify(
            {
                "generatedCount": len(generated_scenes),
                "screenplay": screenplay.to_dict(include_scenes=True),
            }
        ),
        200,
    )


@generation_bp.post("/dialogue")
@login_required
def refine_dialogue_endpoint():
    data = request.get_json(silent=True) or {}
    scene_id = data.get("sceneId")
    if not scene_id:
        return jsonify({"error": "sceneId is required."}), 400
    scene = db.session.get(Scene, int(scene_id))
    if not scene:
        return jsonify({"error": "Scene not found."}), 404

    project, err = get_owned_project_or_404(scene.screenplay.project_id)
    if err:
        return err

    mode = (data.get("mode") or "naturalize_dialogue").strip()
    instruction = (data.get("instruction") or "").strip()
    language = (data.get("language") or project.language or "English").strip()

    characters_context = "\n".join(
        f"- {c.name} ({c.role}): {c.personality}" for c in project.characters
    ) or "Standard characters."

    service = ScreenplayService()
    try:
        updated = service.refine_scene_dialogue(
            title=project.title,
            genre=project.genre,
            language=language,
            characters_context=characters_context,
            scene=scene.to_dict(),
            mode=mode,
            instruction=instruction,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    scene.heading = updated["heading"]
    scene.int_ext = updated["intExt"]
    scene.location = updated["location"]
    scene.time_of_day = updated["timeOfDay"]
    scene.description = updated["description"]
    scene.main_action = updated["mainAction"]
    scene.characters_json = updated["characters"]
    scene.props_json = updated["props"]
    scene.costumes_json = updated["costumes"]
    scene.special_requirements = updated["specialRequirements"]
    scene.estimated_duration = updated["estimatedDuration"]
    scene.content = updated["content"]
    scene.needs_review = True

    db.session.commit()
    return jsonify({"scene": scene.to_dict(include_dialogues=True)}), 200


@generation_bp.post("/production")
@login_required
def generate_production_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    project, err = get_owned_project_or_404(int(project_id))
    if err:
        return err

    scenes = project.screenplay.scenes if project.screenplay else []
    scenes_summary = "\n".join(
        f"Scene {s.scene_number}: {s.heading} | Cast: {s.characters_json} | Props: {s.props_json} | Req: {s.special_requirements}"
        for s in scenes
    ) or "No scenes drafted yet."
    characters_summary = "\n".join(
        f"- {c.name} ({c.role})" for c in project.characters
    ) or "No characters defined yet."

    service = ProductionService()
    try:
        generated = service.generate_production_plan(
            title=project.title,
            genre=project.genre,
            scenes_summary=scenes_summary,
            characters_summary=characters_summary,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    plan = project.production_plan
    if not plan:
        plan = ProductionPlan(project_id=project.id)
        db.session.add(plan)

    plan.cast_requirements = generated["castRequirements"]
    plan.location_requirements = generated["locationRequirements"]
    plan.props_requirements = generated["propsRequirements"]
    plan.costume_requirements = generated["costumeRequirements"]
    plan.equipment_requirements = generated["equipmentRequirements"]
    plan.special_requirements = generated["specialRequirements"]
    plan.production_notes = generated["productionNotes"]
    plan.approved = False

    db.session.commit()
    return jsonify({"productionPlan": plan.to_dict()}), 200


@generation_bp.post("/schedule")
@login_required
def generate_schedule_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    project, err = get_owned_project_or_404(int(project_id))
    if err:
        return err

    scenes = project.screenplay.scenes if project.screenplay else []
    scenes_summary = "\n".join(
        f"Scene {s.scene_number}: {s.heading} | Location: {s.location} | Cast: {s.characters_json} | Est: {s.estimated_duration}m"
        for s in scenes
    ) or "No scenes drafted yet."
    constraints = (data.get("constraints") or "").strip()

    service = ProductionService()
    try:
        schedule_rows = service.generate_shooting_schedule(
            title=project.title,
            scenes_summary=scenes_summary,
            constraints=constraints,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    ShootingSchedule.query.filter_by(project_id=project.id).delete()
    for row in schedule_rows:
        db.session.add(
            ShootingSchedule(
                project_id=project.id,
                shooting_day=row["day"],
                scenes=row["scenes"],
                location=row["location"],
                cast_required=row["cast"],
                estimated_duration=row["duration"],
                notes=row["notes"],
            )
        )

    db.session.commit()
    return jsonify({"shootingSchedule": [s.to_dict() for s in project.shooting_schedules]}), 200


@generation_bp.post("/budget")
@login_required
def generate_budget_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    project, err = get_owned_project_or_404(int(project_id))
    if err:
        return err

    currency = (data.get("currency") or "USD").strip().upper()
    production_days = max(1, int(data.get("productionDays", 12)))
    scenes_count = len(project.screenplay.scenes) if project.screenplay else 0

    service = ProductionService()
    try:
        items = service.generate_budget(
            title=project.title,
            genre=project.genre,
            currency=currency,
            production_days=production_days,
            scenes_count=scenes_count,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    plan = project.production_plan
    if not plan:
        plan = ProductionPlan(project_id=project.id)
        db.session.add(plan)

    plan.currency = currency
    plan.production_days = production_days
    plan.budget_items_json = items
    plan.estimated_budget = sum(float(i["amount"]) for i in items)

    db.session.commit()
    return jsonify({"productionPlan": plan.to_dict()}), 200


@generation_bp.post("/emotions")
@login_required
def analyze_emotions_endpoint():
    data = request.get_json(silent=True) or {}
    project_id = data.get("projectId")
    if not project_id:
        return jsonify({"error": "projectId is required."}), 400
    try:
        project_id_int = int(project_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid projectId."}), 400

    project, err = get_owned_project_or_404(project_id_int)
    if err:
        return err

    story_context = project.story_idea or ""
    if project.story:
        story_context = (
            f"Logline: {project.story.logline}\n"
            f"Synopsis: {project.story.detailed_synopsis or project.story.synopsis}"
        )

    characters_context = "\n".join(
        f"- {c.name} ({c.role}): Personality: {c.personality}; Motivation: {c.motivation}"
        for c in project.characters
    ) or "No characters defined yet."

    scenes = (
        [s.to_dict() for s in project.screenplay.scenes]
        if project.screenplay and project.screenplay.scenes
        else []
    )

    if not scenes and not story_context.strip():
        return jsonify({"error": "Add a story or screenplay scenes first to analyze emotions."}), 400

    language = (data.get("language") or project.language or "English").strip()

    service = ScreenplayService()
    try:
        analysis = service.analyze_emotions(
            title=project.title,
            genre=project.genre,
            tone=project.tone or "Dramatic",
            language=language,
            story_context=story_context,
            characters_context=characters_context,
            scenes=scenes,
        )
    except GroqServiceError as exc:
        return jsonify({"error": exc.message}), exc.status_code

    if project.story:
        meta = dict(project.story.metadata_json or {})
        meta["emotionAnalysis"] = analysis
        project.story.metadata_json = meta
        db.session.commit()

    return jsonify({"emotionAnalysis": analysis}), 200
