from datetime import datetime, timezone
from ..extensions import db


class Screenplay(db.Model):
    __tablename__ = "screenplays"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer,
        db.ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, default="")
    version = db.Column(db.String(40), default="v1.0", nullable=False)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    project = db.relationship("Project", back_populates="screenplay")
    scenes = db.relationship(
        "Scene",
        back_populates="screenplay",
        cascade="all, delete-orphan",
        order_by="Scene.scene_number",
        lazy=True,
    )

    def to_dict(self, include_scenes: bool = True) -> dict:
        data = {
            "id": self.id,
            "projectId": self.project_id,
            "title": self.title,
            "content": self.content,
            "version": self.version,
            "createdAt": self.created_at.isoformat(),
            "updatedAt": self.updated_at.isoformat(),
        }
        if include_scenes:
            data["scenes"] = [s.to_dict(include_dialogues=True) for s in self.scenes]
        return data


class Scene(db.Model):
    __tablename__ = "scenes"

    id = db.Column(db.Integer, primary_key=True)
    screenplay_id = db.Column(
        db.Integer,
        db.ForeignKey("screenplays.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    scene_number = db.Column(db.Integer, nullable=False)
    heading = db.Column(db.String(255), nullable=False)
    int_ext = db.Column(db.String(20), default="INT.")
    location = db.Column(db.String(200), default="")
    time_of_day = db.Column(db.String(60), default="DAY")
    description = db.Column(db.Text, default="")
    main_action = db.Column(db.Text, default="")
    characters_json = db.Column(db.JSON, default=list)
    props_json = db.Column(db.JSON, default=list)
    costumes_json = db.Column(db.JSON, default=list)
    special_requirements = db.Column(db.Text, default="")
    estimated_duration = db.Column(db.Float, default=2.0)
    content = db.Column(db.Text, default="")
    needs_review = db.Column(db.Boolean, default=False, nullable=False)

    screenplay = db.relationship("Screenplay", back_populates="scenes")
    dialogues = db.relationship(
        "Dialogue",
        back_populates="scene",
        cascade="all, delete-orphan",
        order_by="Dialogue.order_index",
        lazy=True,
    )

    def to_dict(self, include_dialogues: bool = False) -> dict:
        data = {
            "id": self.id,
            "screenplayId": self.screenplay_id,
            "sceneNumber": self.scene_number,
            "heading": self.heading,
            "intExt": self.int_ext,
            "location": self.location,
            "timeOfDay": self.time_of_day,
            "description": self.description,
            "mainAction": self.main_action,
            "characters": self.characters_json or [],
            "props": self.props_json or [],
            "costumes": self.costumes_json or [],
            "specialRequirements": self.special_requirements,
            "estimatedDuration": self.estimated_duration,
            "content": self.content,
            "needsReview": self.needs_review,
        }
        if include_dialogues:
            data["dialogues"] = [d.to_dict() for d in self.dialogues]
        return data


class Dialogue(db.Model):
    __tablename__ = "dialogues"

    id = db.Column(db.Integer, primary_key=True)
    scene_id = db.Column(
        db.Integer, db.ForeignKey("scenes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    character_name = db.Column(db.String(120), nullable=False)
    dialogue_text = db.Column(db.Text, nullable=False)
    parenthetical = db.Column(db.String(200), default="")
    order_index = db.Column(db.Integer, default=0, nullable=False)

    scene = db.relationship("Scene", back_populates="dialogues")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "sceneId": self.scene_id,
            "characterName": self.character_name,
            "dialogueText": self.dialogue_text,
            "parenthetical": self.parenthetical,
            "orderIndex": self.order_index,
        }
