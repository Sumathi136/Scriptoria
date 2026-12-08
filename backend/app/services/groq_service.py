import json
import os
import re
import time
from typing import Any
from flask import current_app
from groq import APIConnectionError, APIStatusError, APITimeoutError, Groq, RateLimitError


class GroqServiceError(Exception):
    """Structured error raised by GroqService with an HTTP-friendly status code."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GroqService:
    """Reusable wrapper around the Groq Cloud SDK with model routing, retries, and JSON validation."""

    def __init__(
        self,
        api_key: str | None = None,
        creative_model: str | None = None,
        fast_model: str | None = None,
        timeout: float = 60.0,
        max_retries: int = 2,
    ):
        self.api_key = api_key if api_key is not None else self._get_config("GROQ_API_KEY", "")
        self.creative_model = creative_model or self._get_config(
            "GROQ_MODEL_CREATIVE", "llama-3.3-70b-versatile"
        )
        self.fast_model = fast_model or self._get_config(
            "GROQ_MODEL_FAST", "llama-3.1-8b-instant"
        )
        self.timeout = timeout
        self.max_retries = max_retries
        self._client: Groq | None = None

    @staticmethod
    def _get_config(key: str, default: str) -> str:
        try:
            if key in current_app.config and current_app.config[key] is not None:
                return current_app.config[key]
            return os.getenv(key, default)
        except RuntimeError:
            return os.getenv(key, default)

    @property
    def is_configured(self) -> bool:
        key = (self.api_key or "").strip()
        return bool(key) and key != "your_groq_api_key_here"

    def _get_client(self) -> Groq:
        if not self.is_configured:
            raise GroqServiceError(
                "GROQ_API_KEY is not configured in backend environment variables.",
                status_code=503,
            )
        if self._client is None:
            self._client = Groq(api_key=self.api_key, timeout=self.timeout)
        return self._client

    def select_model(self, mode: str = "creative") -> str:
        return self.fast_model if mode == "fast" else self.creative_model

    def _pick_fallback_model(self) -> str | None:
        """Pick an available chat model from Groq's catalog if the configured model is unavailable."""
        try:
            available = self.list_available_models()
        except GroqServiceError:
            return None
        preferred_prefixes = (
            "llama-3.3",
            "llama-3.1-70b",
            "llama-3.1-8b",
            "llama3-",
            "mixtral",
            "gemma",
            "qwen",
        )
        excluded = ("whisper", "guard", "tts", "playai")
        candidates = [m for m in available if not any(ex in m.lower() for ex in excluded)]
        for prefix in preferred_prefixes:
            for m in candidates:
                if m.lower().startswith(prefix):
                    return m
        return candidates[0] if candidates else None

    def list_available_models(self) -> list[str]:
        """Query the Groq model catalog to verify supported model IDs."""
        client = self._get_client()
        try:
            response = client.models.list()
            return [m.id for m in getattr(response, "data", [])]
        except APITimeoutError as exc:
            raise GroqServiceError("Timed out querying Groq model catalog.", 504) from exc
        except APIStatusError as exc:
            raise GroqServiceError(f"Groq API error ({exc.status_code}): {exc.message}", 502) from exc
        except APIConnectionError as exc:
            raise GroqServiceError("Unable to reach Groq Cloud API.", 503) from exc

    def _execute_with_retry(self, fn):
        last_exc = None
        for attempt in range(self.max_retries + 1):
            try:
                return fn()
            except RateLimitError as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    time.sleep(1.5 * (attempt + 1))
                    continue
                raise GroqServiceError(
                    "Groq API rate limit exceeded. Please retry shortly.", status_code=429
                ) from exc
            except APITimeoutError as exc:
                raise GroqServiceError(
                    "Groq API request timed out. Try a smaller batch or retry.", status_code=504
                ) from exc
            except APIConnectionError as exc:
                raise GroqServiceError(
                    "Network error connecting to Groq Cloud API.", status_code=503
                ) from exc
            except APIStatusError as exc:
                raise GroqServiceError(
                    f"Groq API error ({exc.status_code}): {exc.message}", status_code=502
                ) from exc
        raise GroqServiceError(str(last_exc or "Unknown Groq error"), status_code=502)

    def generate_text(
        self,
        prompt: str,
        system_prompt: str = "You are Scriptoria, an expert film pre-production AI assistant.",
        mode: str = "creative",
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> str:
        client = self._get_client()
        model = self.select_model(mode)

        def _call(selected_model: str):
            completion = client.chat.completions.create(
                model=selected_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return completion.choices[0].message.content or ""

        try:
            return self._execute_with_retry(lambda: _call(model))
        except GroqServiceError as exc:
            if "model_not_found" in exc.message:
                fallback = self._pick_fallback_model()
                if fallback and fallback != model:
                    return self._execute_with_retry(lambda: _call(fallback))
            raise

    @staticmethod
    def parse_json_response(raw_text: str) -> dict[str, Any]:
        """Parse JSON from model output, stripping markdown fences if present."""
        text = (raw_text or "").strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
        try:
            parsed = json.loads(text)
            if not isinstance(parsed, dict):
                raise ValueError("Expected JSON object at root.")
            return parsed
        except (json.JSONDecodeError, ValueError) as exc:
            # Attempt extracting outermost JSON object
            match = re.search(r"\{.*\}", text, re.DOTALL)
            if match:
                try:
                    parsed = json.loads(match.group(0))
                    if isinstance(parsed, dict):
                        return parsed
                except json.JSONDecodeError:
                    pass
            raise GroqServiceError(
                f"Failed to parse structured JSON from Groq response: {exc}",
                status_code=502,
            ) from exc

    def generate_json(
        self,
        prompt: str,
        system_prompt: str = "You are Scriptoria. Return valid JSON only.",
        mode: str = "creative",
        temperature: float = 0.4,
        max_tokens: int = 3072,
    ) -> dict[str, Any]:
        client = self._get_client()
        model = self.select_model(mode)

        effective_max_tokens = max(max_tokens, 8192)

        def _call(selected_model: str, use_json_mode: bool = True):
            kwargs: dict[str, Any] = {
                "model": selected_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt},
                ],
                "temperature": temperature,
                "max_tokens": effective_max_tokens,
            }
            if use_json_mode:
                kwargs["response_format"] = {"type": "json_object"}
            completion = client.chat.completions.create(**kwargs)
            return completion.choices[0].message.content or "{}"

        try:
            raw = self._execute_with_retry(lambda: _call(model, True))
        except GroqServiceError as exc:
            if "model_not_found" in exc.message:
                fallback = self._pick_fallback_model()
                if fallback and fallback != model:
                    raw = self._execute_with_retry(lambda: _call(fallback, True))
                else:
                    raise
            elif "json_validate_failed" in exc.message:
                raw = self._execute_with_retry(lambda: _call(model, False))
            else:
                raise
        return self.parse_json_response(raw)
