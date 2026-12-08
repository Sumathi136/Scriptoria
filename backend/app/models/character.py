from datetime import datetime, timezone
from ..extensions import db


class Character(db.Model):
    __tablename__ = "characters"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = db.Column(db.String(120), nullable=False)
    age = db.Column(db.String(30), default="")
    gender = db.Column(db.String(40), default="")
    role = db.Column(db.String(120), default="Supporting")
    category = db.Column(db.String(60), default="Supporting")
    appearance = db.Column(db.Text, default="")
    personality = db.Column(db.Text, default="")
    background = db.Column(db.Text, default="")
    motivation = db.Column(db.Text, default="")
    goals = db.Column(db.Text, default="")
    relationships = db.Column(db.Text, default="")
    details_json = db.Column(db.JSON, default=dict)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    project = db.relationship("Project", back_populates="characters")

    def to_dict(self) -> dict:
        details = self.details_json or {}
        return {
            "id": self.id,
            "projectId": self.project_id,
            "name": self.name,
            "age": self.age,
            "gender": self.gender,
            "role": self.role,
            "category": self.category,
            "appearance": self.appearance,
            "personality": self.personality,
            "background": self.background,
            "motivation": self.motivation,
            "goals": self.goals,
            "relationships": self.relationships,
            "details": details,
            **details,
            "createdAt": self.created_at.isoformat(),
        }
