"""Empathy Bot package entrypoints and conversation coordinator."""

import os
from typing import Any, Dict, List, Optional

from .fallback import detect_emotion, detect_language, generate_fallback_reply, generate_gentle_closing
from .llm import call_gemini, call_groq, resolve_provider_config
from .safety import evaluate_safety


def _resolve_key(provider: str, api_key_override: Optional[str]) -> str:
    """Return the override key if provided, otherwise read from environment."""
    if api_key_override and api_key_override.strip():
        return api_key_override.strip()
    env_var = "GEMINI_API_KEY" if provider == "gemini" else "GROQ_API_KEY"
    return os.environ.get(env_var, "").strip()


def _try_llm_reply(
    message: str,
    history: List[Dict[str, str]],
    provider_override: Optional[str],
    api_key_override: Optional[str],
    mood: Optional[str] = None,
    language: Optional[str] = None,
) -> Optional[Dict[str, str]]:
    """Attempt an external free-tier LLM call, returning None on fallback or failure."""
    config = resolve_provider_config(provider_override, api_key_override)
    if config.provider not in ("gemini", "groq"):
        return None
    key = _resolve_key(config.provider, api_key_override)
    if not key:
        return None
    hints = []
    if mood:
        hints.append(f"User mood check-in: {mood}")
    if language and language.strip().lower() != "auto":
        hints.append(f"Reply strictly in this language/style: {language.strip()}")
    prompt_message = f"[{'; '.join(hints)}]\n{message}" if hints else message
    try:
        if config.provider == "gemini":
            text = call_gemini(prompt_message, history, key, config.model)
        else:
            text = call_groq(prompt_message, history, key, config.model)
        return {"reply": text, "provider_used": f"{config.provider} ({config.model})"}
    except Exception:
        return None


def process_chat_turn(
    message: str,
    history: Optional[List[Dict[str, str]]] = None,
    active_exercise: Optional[str] = None,
    exercise_step: int = 0,
    provider_override: Optional[str] = None,
    api_key_override: Optional[str] = None,
    mood: Optional[str] = None,
    language: Optional[str] = None,
) -> Dict[str, Any]:
    """Handle one conversational turn with safety rules taking absolute precedence."""
    history = history or []
    resolved_lang = detect_language(message, language)
    _, emotion_label, _ = detect_emotion(message, resolved_lang)
    safety = evaluate_safety(message)

    if safety.triggered and safety.response:
        return {
            "reply": safety.response,
            "safety_category": safety.category,
            "stop_exercises": safety.stop_exercises,
            "active_exercise": None if safety.stop_exercises else active_exercise,
            "exercise_step": 0 if safety.stop_exercises else exercise_step,
            "provider_used": "safety-guardrail",
            "detected_emotion": emotion_label,
            "reply_language": resolved_lang,
        }

    if not active_exercise:
        llm_result = _try_llm_reply(
            message,
            history,
            provider_override,
            api_key_override,
            mood=mood,
            language=language,
        )
        if llm_result:
            return {
                "reply": llm_result["reply"],
                "safety_category": "none",
                "stop_exercises": False,
                "active_exercise": active_exercise,
                "exercise_step": exercise_step,
                "provider_used": llm_result["provider_used"],
                "detected_emotion": emotion_label,
                "reply_language": resolved_lang,
            }

    reply, next_ex, next_step, detected_emotion, used_lang = generate_fallback_reply(
        message=message,
        history=history,
        active_exercise=active_exercise,
        exercise_step=exercise_step,
        language_override=language,
    )
    return {
        "reply": reply,
        "safety_category": "none",
        "stop_exercises": False,
        "active_exercise": next_ex,
        "exercise_step": next_step,
        "provider_used": "local-compassion-engine",
        "detected_emotion": detected_emotion,
        "reply_language": used_lang,
    }


def close_conversation(
    history: Optional[List[Dict[str, str]]] = None,
    provider_override: Optional[str] = None,
    api_key_override: Optional[str] = None,
    language: Optional[str] = None,
) -> Dict[str, str]:
    """Generate a gentle closing summary."""
    history = history or []
    closing_prompt = (
        "The user is ready to wrap up our conversation for now. "
        "Please close gently in 2-4 warm sentences: summarize one positive thing they did or said today, "
        "and remind them they can come back anytime."
    )
    if history:
        llm_result = _try_llm_reply(closing_prompt, history, provider_override, api_key_override, language=language)
        if llm_result:
            return {"reply": llm_result["reply"], "provider_used": llm_result["provider_used"]}
    return {"reply": generate_gentle_closing(history, language=language), "provider_used": "local-compassion-engine"}
