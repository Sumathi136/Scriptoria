from datetime import datetime, timezone
from ..extensions import db


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = db.Column(db.String(200), nullable=False)
    genre = db.Column(db.String(100), nullable=False)
    language = db.Column(db.String(60), default="English", nullable=False)
    duration = db.Column(db.Integer, default=120, nullable=False)
    target_audience = db.Column(db.String(120), default="General")
    story_idea = db.Column(db.Text, nullable=False)
    tone = db.Column(db.String(120), default="Dramatic")
    additional_instructions = db.Column(db.Text, default="")
    status = db.Column(db.String(60), default="Concept", nullable=False)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = db.relationship("User", back_populates="projects")
    story = db.relationship(
        "Story", back_populates="project", uselist=False, cascade="all, delete-orphan"
    )
    characters = db.relationship(
        "Character", back_populates="project", cascade="all, delete-orphan", lazy=True
    )
    screenplay = db.relationship(
        "Screenplay", back_populates="project", uselist=False, cascade="all, delete-orphan"
    )
    production_plan = db.relationship(
        "ProductionPlan", back_populates="project", uselist=False, cascade="all, delete-orphan"
    )
    shooting_schedules = db.relationship(
        "ShootingSchedule", back_populates="project", cascade="all, delete-orphan", lazy=True
    )
    chat_history = db.relationship(
        "ChatHistory", back_populates="project", cascade="all, delete-orphan", lazy=True
    )

    def to_dict(self, include_relations: bool = False) -> dict:
        data = {
            "id": self.id,
            "userId": self.user_id,
            "title": self.title,
            "genre": self.genre,
            "language": self.language,
            "duration": self.duration,
            "targetAudience": self.target_audience,
            "storyIdea": self.story_idea,
            "tone": self.tone,
            "additionalInstructions": self.additional_instructions,
            "status": self.status,
            "createdAt": self.created_at.isoformat(),
            "updatedAt": self.updated_at.isoformat(),
        }
        if include_relations:
            data["story"] = self.story.to_dict() if self.story else None
            data["characters"] = [c.to_dict() for c in self.characters]
            data["screenplay"] = self.screenplay.to_dict(include_scenes=True) if self.screenplay else None
            data["productionPlan"] = self.production_plan.to_dict() if self.production_plan else None
            data["shootingSchedule"] = [s.to_dict() for s in self.shooting_schedules]
            data["chatHistory"] = [m.to_dict() for m in self.chat_history]
        return data
