from typing import Any
from .groq_service import GroqService


SCREENPLAY_SYSTEM_PROMPT = """You are Scriptoria's Senior Screenwriter.
Write industry-standard formatted screenplay scenes grounded in the approved story and character profiles.
Maintain strict character consistency (names, ages, professions, speaking styles).
Return ONLY a valid JSON object with a single top-level key "scenes" containing an array of scene objects:
{
  "scenes": [
    {
      "heading": "INT. LOCATION - NIGHT",
      "intExt": "INT.",
      "location": "Location Name",
      "timeOfDay": "NIGHT",
      "description": "One-sentence summary of the scene.",
      "mainAction": "Key physical action in the scene.",
      "characters": ["Character Name"],
      "dialogueSummary": "Summary of what is communicated.",
      "props": ["Prop 1", "Prop 2"],
      "costumes": ["Costume note"],
      "specialRequirements": "Lighting, SFX, or stunt notes.",
      "estimatedDuration": 2.5,
      "content": "INT. LOCATION - NIGHT\\n\\nAction line...\\n\\n                    CHARACTER\\n          Dialogue..."
    }
  ]
}"""


class ScreenplayService:
    """Generates batched screenplay scenes and refines dialogue via GroqService."""

    def __init__(self, groq_service: GroqService | None = None):
        self.groq = groq_service or GroqService()

    def generate_scenes_batch(
        self,
        *,
        title: str,
        genre: str,
        language: str,
        tone: str,
        duration: int,
        story_context: str,
        characters_context: str,
        previous_headings: list[str],
        batch_size: int = 3,
        format_style: str = "Feature Film",
        instructions: str = "",
    ) -> list[dict[str, Any]]:
        prompt_parts = [
            f"PROJECT: {title} ({format_style}, {genre}, {duration} min, Tone: {tone}, Language: {language})",
            f"APPROVED STORY:\n{story_context}",
            f"CHARACTER BIBLE (maintain strict consistency):\n{characters_context}",
            f"TASK: Generate the next {batch_size} sequential screenplay scene(s) in {language}.",
        ]
        if previous_headings:
            prompt_parts.append(
                f"PREVIOUSLY GENERATED SCENES (continue from here without repeating): {', '.join(previous_headings)}"
            )
        if instructions:
            prompt_parts.append(f"DIRECTOR/WRITER INSTRUCTIONS: {instructions}")

        raw = self.groq.generate_json(
            prompt="\n\n".join(prompt_parts),
            system_prompt=SCREENPLAY_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.65,
            max_tokens=3800,
        )
        scenes = raw.get("scenes")
        if not isinstance(scenes, list):
            return []
        return [self.normalize_scene(s) for s in scenes if isinstance(s, dict) and s.get("heading")]

    def refine_scene_dialogue(
        self,
        *,
        title: str,
        genre: str,
        language: str,
        characters_context: str,
        scene: dict[str, Any],
        mode: str = "naturalize_dialogue",
        instruction: str = "",
    ) -> dict[str, Any]:
        mode_directives = {
            "more_suspenseful": "Rewrite the scene action and dialogue to heighten tension, subtext, and suspense.",
            "more_emotional": "Deepen the emotional resonance and vulnerability in the character dialogue.",
            "naturalize_dialogue": "Make the dialogue sound natural, distinct per character, and free of exposition.",
            "shorten": "Tighten the scene pacing and trim unnecessary lines while keeping the core beat.",
            "expand": "Expand the scene with richer visual action and character interaction.",
            "regenerate": "Rewrite this scene fresh while preserving its narrative purpose.",
        }
        directive = mode_directives.get(mode, mode_directives["naturalize_dialogue"])

        prompt = (
            f"PROJECT: {title} ({genre}, Language: {language})\n"
            f"CHARACTERS:\n{characters_context}\n"
            f"DIRECTIVE: {directive}\n"
            f"ADDITIONAL NOTE: {instruction}\n"
            f"CURRENT SCENE:\nHeading: {scene.get('heading')}\nContent:\n{scene.get('content')}\n"
            'Return JSON with {"scenes": [ ...single updated scene object... ]}.'
        )
        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=SCREENPLAY_SYSTEM_PROMPT,
            mode="creative",
            temperature=0.6,
            max_tokens=2400,
        )
        scenes = raw.get("scenes") or []
        if isinstance(scenes, list) and scenes and isinstance(scenes[0], dict):
            return self.normalize_scene(scenes[0])
        return self.normalize_scene(scene)

    @staticmethod
    def normalize_scene(s: dict[str, Any]) -> dict[str, Any]:
        return {
            "heading": str(s.get("heading", "INT. LOCATION - DAY")).strip(),
            "intExt": str(s.get("intExt", "INT.")).strip(),
            "location": str(s.get("location", "Unknown Location")).strip(),
            "timeOfDay": str(s.get("timeOfDay", "DAY")).strip(),
            "description": str(s.get("description", "")),
            "mainAction": str(s.get("mainAction", "")),
            "characters": [str(c) for c in (s.get("characters") or [])],
            "props": [str(p) for p in (s.get("props") or [])],
            "costumes": [str(c) for c in (s.get("costumes") or [])],
            "specialRequirements": str(s.get("specialRequirements", "")),
            "estimatedDuration": float(s.get("estimatedDuration") or 2.0),
            "content": str(s.get("content", "")),
        }

    def analyze_emotions(
        self,
        *,
        title: str,
        genre: str,
        tone: str,
        language: str,
        story_context: str,
        characters_context: str,
        scenes: list[dict[str, Any]],
    ) -> dict[str, Any]:
        """Analyze emotional beats, theme alignment, and character acting cues across scenes and dialogues."""
        system_prompt = """You are Scriptoria's Film Performance & Emotion Director.
Analyze the screenplay scenes, dialogues, and story to identify exact emotions, theme alignment, and acting directions for movie planning.
Return ONLY a valid JSON object with this exact structure:
{
  "overallThemeTone": "2-3 sentence summary of how the emotional arc serves the film's central theme.",
  "emotionalArc": ["Opening Mood", "Midpoint Shift", "Climax Peak", "Resolution Tone"],
  "characterArcs": [
    {
      "characterName": "Name",
      "coreEmotion": "Primary emotional state",
      "actingStyle": "Overall performance & body-language guidance for the actor"
    }
  ],
  "sceneEmotions": [
    {
      "sceneNumber": 1,
      "heading": "INT. LOCATION - NIGHT",
      "dominantEmotion": "Suspense / Fear / Grief / Joy / Anger / Determination",
      "secondaryEmotion": "Underlying subtext emotion",
      "intensity": 8,
      "themeConnection": "How this scene's emotion reinforces the film's theme.",
      "directingNote": "Camera, lighting, pacing, and mood cue for the director.",
      "characterPerformances": [
        {
          "characterName": "Character Name",
          "emotion": "Specific emotion",
          "dialogueCue": "How to deliver the lines (pace, volume, pauses, subtext)",
          "actingDirection": "Facial expression, posture, and physical blocking cue"
        }
      ]
    }
  ]
}"""

        scenes_block = "\n\n".join(
            f"SCENE {s.get('sceneNumber', idx + 1)}: {s.get('heading', '')}\n"
            f"Description: {s.get('description', '')}\n"
            f"Script/Dialogue:\n{s.get('content', '')}"
            for idx, s in enumerate(scenes)
        )
        if not scenes_block:
            scenes_block = "No screenplay scenes drafted yet. Analyze based on the story beats and characters."

        prompt = (
            f"PROJECT: {title} ({genre}, Tone: {tone}, Language: {language})\n\n"
            f"STORY CONTEXT:\n{story_context}\n\n"
            f"CHARACTERS:\n{characters_context}\n\n"
            f"SCENES & DIALOGUES:\n{scenes_block}\n\n"
            f"IMPORTANT LANGUAGE REQUIREMENT: Write ALL descriptive text values (overallThemeTone, emotionalArc, actingStyle, dominantEmotion, secondaryEmotion, themeConnection, directingNote, dialogueCue, actingDirection) in {language}. Keep the JSON keys in English."
        )

        raw = self.groq.generate_json(
            prompt=prompt,
            system_prompt=system_prompt,
            mode="analytical",
            temperature=0.35,
            max_tokens=3600,
        )

        scene_emotions = []
        for idx, item in enumerate(raw.get("sceneEmotions") or []):
            if not isinstance(item, dict):
                continue
            try:
                intensity = max(1, min(10, int(item.get("intensity", 5))))
            except (TypeError, ValueError):
                intensity = 5
            perfs = []
            for p in item.get("characterPerformances") or []:
                if isinstance(p, dict):
                    perfs.append(
                        {
                            "characterName": str(p.get("characterName", "Character")),
                            "emotion": str(p.get("emotion", "Neutral")),
                            "dialogueCue": str(p.get("dialogueCue", "")),
                            "actingDirection": str(p.get("actingDirection", "")),
                        }
                    )
            scene_emotions.append(
                {
                    "sceneNumber": int(item.get("sceneNumber") or idx + 1),
                    "heading": str(item.get("heading", f"SCENE {idx + 1}")),
                    "dominantEmotion": str(item.get("dominantEmotion", "Dramatic")),
                    "secondaryEmotion": str(item.get("secondaryEmotion", "")),
                    "intensity": intensity,
                    "themeConnection": str(item.get("themeConnection", "")),
                    "directingNote": str(item.get("directingNote", "")),
                    "characterPerformances": perfs,
                }
            )

        character_arcs = []
        for c in raw.get("characterArcs") or []:
            if isinstance(c, dict):
                character_arcs.append(
                    {
                        "characterName": str(c.get("characterName", "Character")),
                        "coreEmotion": str(c.get("coreEmotion", "")),
                        "actingStyle": str(c.get("actingStyle", "")),
                    }
                )

        return {
            "overallThemeTone": str(raw.get("overallThemeTone", "")),
            "emotionalArc": [str(a) for a in (raw.get("emotionalArc") or [])],
            "characterArcs": character_arcs,
            "sceneEmotions": scene_emotions,
        }
