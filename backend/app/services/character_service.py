from typing import Any
from .groq_service import GroqService


CHARACTER_SYSTEM_PROMPT = """You are Scriptoria's Character Psychologist and Casting Architect.
Create rich, consistent, non-stereotypical film character profiles grounded in the project's story.
Return ONLY a valid JSON object with a single top-level key "characters" containing an array of character objects:
{
  "characters": [
    {
      "name": "string",
      "age": "string",
      "gender": "string",
      "role": "string",
      "category": "Protagonist | Antagonist | Supporting | Minor",
      "importance": "Lead | High | Medium | Low",
      "appearance": "string",
      "clothingStyle": "string",
      "distinctiveFeatures": "string",
      "personality": "string",
      "strengths": "string",
      "weaknesses": "string",
      "habits": "string",
      "fears": "string",
      "background": "string",
      "familyBackground": "string",
      "educationOrProfession": "string",
      "motivation": "string",
      "goals": "string",
      "desires": "string",
      "internalConflict": "string",
      "externalConflict": "string",
      "initialState": "string",
      "transformation": "string",
      "finalState": "string",
      "relationships": "string"
    }
  ]
}"""


class CharacterService:
    """Generates and refines consistent character profiles via GroqService."""

    def __init__(self, groq_service: GroqService | None = None):
        self.groq = groq_service or GroqService()

    def generate_characters(
        self,
        *,
        title: str,
        genre: str,
        language: str,
        tone: str,
        story_context: str,
        role_count: int = 4,
        focus_notes: str = "",
        existing_names: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        prompt_parts = [
            f"FILM PROJECT: {title} ({genre}, Tone: {tone}, Language: {language})",
            f"STORY CONTEXT:\n{story_context}",
            f"TASK: Generate {role_count} distinct characters including at least 1 Protagonist and 1 Antagonist (unless already present).",
        ]
        if existing_names:
            prompt_parts.append(
                f"EXISTING CHARACTERS TO AVOID DUPLICATING (reference in relationships where helpful): {', '.join(existing_names)}"
            )
        if focus_notes:
            prompt_parts.append(f"USER FOCUS NOTES: {focus_notes}")
        prompt_parts.append(f"Write all character descriptions in {language}.")

        raw = self.groq.generate_json(
            prompt="\n".join(prompt_parts),
            system_prompt=CHARACTER_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.65,
            max_tokens=3500,
        )
        chars = raw.get("characters")
        if not isinstance(chars, list):
            return []
        return [self.normalize_character(c) for c in chars if isinstance(c, dict) and c.get("name")]

    def regenerate_character(
        self,
        *,
        title: str,
        genre: str,
        language: str,
        story_context: str,
        target_character: dict[str, Any],
        instruction: str = "",
    ) -> dict[str, Any]:
        prompt = (
            f"FILM PROJECT: {title} ({genre}, Language: {language})\n"
            f"STORY CONTEXT:\n{story_context}\n"
            f"EXISTING CHARACTER TO REFINE:\n{target_character}\n"
            f"REFINEMENT INSTRUCTION: {instruction or 'Deepen psychology, arc, and relationships while keeping core identity consistent.'}\n"
            'Return JSON with {"characters": [ ...single updated character object... ]}.'
        )
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=CHARACTER_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.6,
            max_tokens=1800,
        )
        chars = raw.get("characters") or []
        if isinstance(chars, list) and chars and isinstance(chars[0], dict):
            return self.normalize_character(chars[0])
        return self.normalize_character(target_character)

    @staticmethod
    def normalize_character(c: dict[str, Any]) -> dict[str, Any]:
        details = {
            "importance": str(c.get("importance", "Medium")),
            "clothingStyle": str(c.get("clothingStyle", "")),
            "distinctiveFeatures": str(c.get("distinctiveFeatures", "")),
            "strengths": str(c.get("strengths", "")),
            "weaknesses": str(c.get("weaknesses", "")),
            "habits": str(c.get("habits", "")),
            "fears": str(c.get("fears", "")),
            "familyBackground": str(c.get("familyBackground", "")),
            "educationOrProfession": str(c.get("educationOrProfession", "")),
            "desires": str(c.get("desires", "")),
            "internalConflict": str(c.get("internalConflict", "")),
            "externalConflict": str(c.get("externalConflict", "")),
            "initialState": str(c.get("initialState", "")),
            "transformation": str(c.get("transformation", "")),
            "finalState": str(c.get("finalState", "")),
        }
        return {
            "name": str(c.get("name", "Unnamed Character")).strip(),
            "age": str(c.get("age", "")),
            "gender": str(c.get("gender", "")),
            "role": str(c.get("role", "Supporting")),
            "category": str(c.get("category", "Supporting")),
            "appearance": str(c.get("appearance", "")),
            "personality": str(c.get("personality", "")),
            "background": str(c.get("background", "")),
            "motivation": str(c.get("motivation", "")),
            "goals": str(c.get("goals", "")),
            "relationships": str(c.get("relationships", "")),
            "details": details,
        }
