from datetime import datetime, timezone
from ..extensions import db


class Story(db.Model):
    __tablename__ = "stories"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer,
        db.ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    logline = db.Column(db.Text, default="")
    synopsis = db.Column(db.Text, default="")
    detailed_synopsis = db.Column(db.Text, default="")
    outline = db.Column(db.Text, default="")
    full_story = db.Column(db.Text, default="")
    structure_json = db.Column(db.JSON, default=dict)
    metadata_json = db.Column(db.JSON, default=dict)
    approved = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    project = db.relationship("Project", back_populates="story")

    def to_dict(self) -> dict:
        meta = self.metadata_json or {}
        return {
            "id": self.id,
            "projectId": self.project_id,
            "logline": self.logline,
            "synopsis": self.synopsis,
            "shortSynopsis": self.synopsis,
            "detailedSynopsis": self.detailed_synopsis,
            "outline": meta.get("outlineList") or self.outline,
            "fullStory": self.full_story,
            "structure": self.structure_json or {},
            "metadata": meta,
            "suggestedTitles": meta.get("suggestedTitles", []),
            "coreConcept": meta.get("coreConcept", ""),
            "centralTheme": meta.get("centralTheme", ""),
            "mainConflict": meta.get("mainConflict", ""),
            "secondaryConflicts": meta.get("secondaryConflicts", ""),
            "themes": meta.get("themes", ""),
            "emotionalTone": meta.get("emotionalTone", ""),
            "narrativeStyle": meta.get("narrativeStyle", ""),
            "suggestedEnding": meta.get("suggestedEnding", ""),
            "approved": self.approved,
            "createdAt": self.created_at.isoformat(),
            "updatedAt": self.updated_at.isoformat(),
        }
