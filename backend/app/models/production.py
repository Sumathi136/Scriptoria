from datetime import datetime, timezone
from ..extensions import db


class ProductionPlan(db.Model):
    __tablename__ = "production_plans"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer,
        db.ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    estimated_budget = db.Column(db.Float, default=0.0)
    currency = db.Column(db.String(10), default="USD")
    production_days = db.Column(db.Integer, default=10)
    cast_requirements = db.Column(db.JSON, default=list)
    location_requirements = db.Column(db.JSON, default=list)
    props_requirements = db.Column(db.JSON, default=list)
    costume_requirements = db.Column(db.JSON, default=list)
    equipment_requirements = db.Column(db.JSON, default=list)
    special_requirements = db.Column(db.JSON, default=list)
    budget_items_json = db.Column(db.JSON, default=list)
    production_notes = db.Column(db.Text, default="")
    approved = db.Column(db.Boolean, default=False, nullable=False)

    project = db.relationship("Project", back_populates="production_plan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "projectId": self.project_id,
            "estimatedBudget": self.estimated_budget,
            "currency": self.currency,
            "productionDays": self.production_days,
            "castRequirements": self.cast_requirements or [],
            "locationRequirements": self.location_requirements or [],
            "propsRequirements": self.props_requirements or [],
            "costumeRequirements": self.costume_requirements or [],
            "equipmentRequirements": self.equipment_requirements or [],
            "specialRequirements": self.special_requirements or [],
            "budgetItems": self.budget_items_json or [],
            "productionNotes": self.production_notes,
            "approved": self.approved,
        }


class ShootingSchedule(db.Model):
    __tablename__ = "shooting_schedules"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shooting_day = db.Column(db.Integer, nullable=False)
    scenes = db.Column(db.JSON, default=list)
    location = db.Column(db.String(200), default="")
    cast_required = db.Column(db.JSON, default=list)
    estimated_duration = db.Column(db.String(60), default="8 hrs")
    notes = db.Column(db.Text, default="")

    project = db.relationship("Project", back_populates="shooting_schedules")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "projectId": self.project_id,
            "shootingDay": self.shooting_day,
            "scenes": self.scenes or [],
            "location": self.location,
            "castRequired": self.cast_required or [],
            "estimatedDuration": self.estimated_duration,
            "notes": self.notes,
        }


class ChatHistory(db.Model):
    __tablename__ = "chat_history"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role = db.Column(db.String(30), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    project = db.relationship("Project", back_populates="chat_history")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "projectId": self.project_id,
            "role": self.role,
            "message": self.message,
            "createdAt": self.created_at.isoformat(),
        }
