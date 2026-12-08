from typing import Any
from .groq_service import GroqService


PRODUCTION_SYSTEM_PROMPT = """You are Scriptoria's Line Producer and Production Manager.
Analyze the screenplay scenes and characters to produce practical pre-production requirements.
Return ONLY a valid JSON object:
{
  "castRequirements": [{"characterName": "string", "role": "string", "sceneCount": 1, "sceneRefs": "1, 2", "estimatedAppearances": "Lead"}],
  "locationRequirements": [{"name": "string", "scenes": "1", "intExt": "INT.", "dayNight": "NIGHT", "notes": "string"}],
  "propsRequirements": ["string"],
  "costumeRequirements": ["string"],
  "equipmentRequirements": ["string"],
  "specialRequirements": ["string"],
  "productionNotes": "string"
}"""

SCHEDULE_SYSTEM_PROMPT = """You are Scriptoria's First Assistant Director (1st AD).
Group scenes intelligently by location and day/night to minimize company moves.
Return ONLY a valid JSON object:
{
  "schedule": [
    {
      "day": 1,
      "scenes": ["Scene 1"],
      "location": "string",
      "cast": ["string"],
      "duration": "8 hrs",
      "notes": "AI Proposal — Requires production team approval."
    }
  ]
}"""

BUDGET_SYSTEM_PROMPT = """You are Scriptoria's Film Line Producer.
Create an illustrative 12-category production budget estimate based on the project's scale and production days.
Clearly mark every AI-suggested line item as an illustrative assumption.
Return ONLY a valid JSON object:
{
  "items": [
    {"category": "Cast", "description": "string", "amount": 10000, "isAssumption": true}
  ]
}"""


class ProductionService:
    """Generates production plans, shooting schedules, and illustrative budgets via GroqService."""

    def __init__(self, groq_service: GroqService | None = None):
        self.groq = groq_service or GroqService()

    def generate_production_plan(
        self, *, title: str, genre: str, scenes_summary: str, characters_summary: str
    ) -> dict[str, Any]:
        prompt = (
            f"PROJECT: {title} ({genre})\n"
            f"CHARACTERS:\n{characters_summary}\n\n"
            f"SCENES:\n{scenes_summary}\n\n"
            "Generate complete cast, location, props, costume, equipment, and special requirements."
        )
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=PRODUCTION_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.4,
            max_tokens=2800,
        )
        return {
            "castRequirements": raw.get("castRequirements") or [],
            "locationRequirements": raw.get("locationRequirements") or [],
            "propsRequirements": raw.get("propsRequirements") or [],
            "costumeRequirements": raw.get("costumeRequirements") or [],
            "equipmentRequirements": raw.get("equipmentRequirements") or [],
            "specialRequirements": raw.get("specialRequirements") or [],
            "productionNotes": str(raw.get("productionNotes", "")),
        }

    def generate_shooting_schedule(
        self, *, title: str, scenes_summary: str, constraints: str = ""
    ) -> list[dict[str, Any]]:
        prompt = (
            f"PROJECT: {title}\n"
            f"SCENES:\n{scenes_summary}\n"
            f"CONSTRAINTS / CAST AVAILABILITY: {constraints or 'Standard 8-10 hr shoot days.'}\n"
            "Group scenes by location and DAY/NIGHT to minimize moves."
        )
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=SCHEDULE_SYSTEM_PROMPT,
            mode="fast",
            temperature=0.3,
            max_tokens=2200,
        )
        schedule = raw.get("schedule") or []
        return [
            {
                "day": int(item.get("day", idx + 1)),
                "scenes": [str(s) for s in (item.get("scenes") or [])],
                "location": str(item.get("location", "Location TBD")),
                "cast": [str(c) for c in (item.get("cast") or [])],
                "duration": str(item.get("duration", "8 hrs")),
                "notes": str(item.get("notes", "AI Proposal — Requires production team approval.")),
            }
            for idx, item in enumerate(schedule)
            if isinstance(item, dict)
        ]

    def generate_budget(
        self,
        *,
        title: str,
        genre: str,
        currency: str,
        production_days: int,
        scenes_count: int,
    ) -> list[dict[str, Any]]:
        prompt = (
            f"PROJECT: {title} ({genre})\n"
            f"CURRENCY: {currency}\n"
            f"PRODUCTION DAYS: {production_days}\n"
            f"TOTAL SCENES: {scenes_count}\n"
            "Generate illustrative estimates across all 12 film budget categories: "
            "Cast, Crew, Locations, Equipment, Props, Costumes, Transport, "
            "Food & Accommodation, Art Department, Special Effects, Post-Production, Contingency."
        )
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=BUDGET_SYSTEM_PROMPT,
            mode="fast",
            temperature=0.3,
            max_tokens=2200,
        )
        items = raw.get("items") or []
        return [
            {
                "id": f"b-{idx + 1}",
                "category": str(item.get("category", "General")),
                "description": str(item.get("description", "Illustrative estimate")),
                "amount": float(item.get("amount") or 0),
                "isAssumption": True,
            }
            for idx, item in enumerate(items)
            if isinstance(item, dict)
        ]
