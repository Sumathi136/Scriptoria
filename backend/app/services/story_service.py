from typing import Any
from .groq_service import GroqService


STORY_SYSTEM_PROMPT = """You are Scriptoria's Lead Story Architect and Film Development Executive.
You transform a filmmaker's movie idea into a cohesive, production-ready story bible.
Return ONLY a valid JSON object with these exact keys:
{
  "suggestedTitles": ["string", "string", "string"],
  "coreConcept": "string",
  "centralTheme": "string",
  "logline": "string",
  "shortSynopsis": "string",
  "detailedSynopsis": "string",
  "structure": {
    "opening": "string",
    "protagonistIntro": "string",
    "incitingIncident": "string",
    "risingAction": "string",
    "majorConflict": "string",
    "midpoint": "string",
    "crisis": "string",
    "climax": "string",
    "resolution": "string"
  },
  "outline": ["1. ...", "2. ...", "3. ...", "4. ...", "5. ...", "6. ...", "7. ..."],
  "mainConflict": "string",
  "secondaryConflicts": "string",
  "themes": "string",
  "emotionalTone": "string",
  "narrativeStyle": "string",
  "suggestedEnding": "string"
}"""


class StoryService:
    """Generates and refines structured film stories via GroqService."""

    def __init__(self, groq_service: GroqService | None = None):
        self.groq = groq_service or GroqService()

    def build_prompt(
        self,
        *,
        title: str,
        genre: str,
        language: str,
        duration: int,
        target_audience: str,
        tone: str,
        story_idea: str,
        additional_instructions: str = "",
        action: str = "generate",
        existing_story: dict[str, Any] | None = None,
        custom_instruction: str = "",
    ) -> str:
        action_directives = {
            "generate": "Create a complete, original, structured film story from the premise.",
            "regenerate": "Reimagine and generate a fresh, compelling take on this premise.",
            "expand_synopsis": "Significantly expand the detailedSynopsis and chronological outline with richer plot beats while keeping the core premise.",
            "rewrite": "Rewrite and polish the story for stronger dramatic momentum and clarity.",
            "modify_ending": "Keep the setup and midpoint intact, but craft a stronger, more surprising suggestedEnding and resolution.",
            "change_genre": "Rework the story structure and tone to fit the updated genre.",
            "improve_plot": "Strengthen causal plot logic, stakes, and character motivation across all 9 beats.",
        }
        directive = action_directives.get(action, action_directives["generate"])

        prompt_parts = [
            f"DIRECTIVE: {directive}",
            f"PROJECT TITLE: {title}",
            f"GENRE: {genre}",
            f"LANGUAGE: {language}",
            f"INTENDED DURATION: {duration} minutes",
            f"TARGET AUDIENCE: {target_audience}",
            f"TONE: {tone}",
            f"CORE STORY IDEA: {story_idea}",
        ]
        if additional_instructions:
            prompt_parts.append(f"ADDITIONAL INSTRUCTIONS: {additional_instructions}")
        if custom_instruction:
            prompt_parts.append(f"USER REFINEMENT REQUEST: {custom_instruction}")
        if existing_story and action != "generate":
            prompt_parts.append(
                f"EXISTING STORY CONTEXT (refine from this): {existing_story}"
            )

        prompt_parts.append(
            f"Write all story content in {language}. Ensure every JSON field is non-empty."
        )
        return "\n".join(prompt_parts)

    def generate_story(self, **kwargs) -> dict[str, Any]:
        prompt = self.build_prompt(**kwargs)
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=STORY_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.65,
            max_tokens=3072,
        )
        return self.normalize_story(raw, fallback_title=kwargs.get("title", "UNTITLED"))

    @staticmethod
    def normalize_story(data: dict[str, Any], fallback_title: str = "UNTITLED") -> dict[str, Any]:
        structure = data.get("structure") if isinstance(data.get("structure"), dict) else {}
        outline = data.get("outline") if isinstance(data.get("outline"), list) else []
        titles = data.get("suggestedTitles") if isinstance(data.get("suggestedTitles"), list) else []

        return {
            "suggestedTitles": titles or [fallback_title],
            "coreConcept": str(data.get("coreConcept", "")),
            "centralTheme": str(data.get("centralTheme", "")),
            "logline": str(data.get("logline", "")),
            "shortSynopsis": str(data.get("shortSynopsis", "")),
            "detailedSynopsis": str(data.get("detailedSynopsis", "")),
            "structure": {
                "opening": str(structure.get("opening", "")),
                "protagonistIntro": str(structure.get("protagonistIntro", "")),
                "incitingIncident": str(structure.get("incitingIncident", "")),
                "risingAction": str(structure.get("risingAction", "")),
                "majorConflict": str(structure.get("majorConflict", "")),
                "midpoint": str(structure.get("midpoint", "")),
                "crisis": str(structure.get("crisis", "")),
                "climax": str(structure.get("climax", "")),
                "resolution": str(structure.get("resolution", "")),
            },
            "outline": [str(item) for item in outline],
            "mainConflict": str(data.get("mainConflict", "")),
            "secondaryConflicts": str(data.get("secondaryConflicts", "")),
            "themes": str(data.get("themes", "")),
            "emotionalTone": str(data.get("emotionalTone", "")),
            "narrativeStyle": str(data.get("narrativeStyle", "")),
            "suggestedEnding": str(data.get("suggestedEnding", "")),
        }
