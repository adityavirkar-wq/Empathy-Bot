"""Compassionate rule-based fallback engine used when no LLM API key is configured or reachable."""

import re
from typing import Dict, List, Optional, Tuple

from .exercises import EXERCISES
from .prompts import REFLECTION_PROMPTS

_EMOTION_KEYWORDS: List[Tuple[re.Pattern, str, str]] = [
    (
        re.compile(r"\b(exhausted|tired|burnout|burned\s+out|drained|worn\s+out|sleepy)\b", re.I),
        "exhausted",
        "That sounds exhausting, and I can hear how much you've been carrying.",
    ),
    (
        re.compile(r"\b(anxious|anxiety|worried|panic|panicking|nervous|overwhelmed|stressed|stress)\b", re.I),
        "overwhelmed",
        "It sounds like your mind is carrying a lot at once right now, and feeling overwhelmed makes so much sense.",
    ),
    (
        re.compile(r"\b(sad|lonely|alone|down|heartbroken|grief|crying|empty|hopeless)\b", re.I),
        "heavy-hearted",
        "I hear how heavy and lonely that feels right now, and I'm really glad you didn't keep it all bottled up.",
    ),
    (
        re.compile(r"\b(angry|mad|frustrated|annoyed|furious|irritated|unfair)\b", re.I),
        "frustrated",
        "I can hear how frustrating that situation has been, and it makes sense that you're feeling worn thin by it.",
    ),
    (
        re.compile(r"\b(stuck|lost|confused|unsure|unmotivated|procrastinating|behind)\b", re.I),
        "stuck",
        "Feeling stuck like that can feel quietly frustrating, especially when you care about moving forward.",
    ),
    (
        re.compile(r"\b(happy|proud|relieved|calm|better|good|grateful|win|accomplished)\b", re.I),
        "encouraged",
        "I'm really glad to hear that—it sounds like a meaningful moment, and you deserve to let yourself feel proud of it.",
    ),
]

_AI_IDENTITY_PATTERN = re.compile(
    r"\b(are\s+you\s+(a\s+)?(therapist|doctor|counselor|human|real|ai)|can\s+you\s+treat|replace\s+therapy)\b",
    re.I,
)

_CREATOR_EN_PATTERN = re.compile(
    r"\b(who\s+(made|created|built|developed|wrote|designed)\s+you|who\s+is\s+your\s+(creator|maker|author|developer)|your\s+creator)\b",
    re.I,
)

_CREATOR_HINGLISH_PATTERN = re.compile(
    r"\b((tumhe|tujhe|aapko|tmhe|ise)\s+kisne\s+banaya|kisne\s+banaya(\s+hai)?(\s+tumhe|\s+aapko)?|banane\s+wala\s+kaun)\b",
    re.I,
)

_EXERCISE_REQUEST_PATTERNS: List[Tuple[re.Pattern, str]] = [
    (re.compile(r"\b(box\s*breath|breathing|breathe)\b", re.I), "box_breathing"),
    (re.compile(r"\b(5[\s-]?4[\s-]?3[\s-]?2[\s-]?1|ground(ing)?)\b", re.I), "grounding_54321"),
    (re.compile(r"\b(body\s*scan)\b", re.I), "body_scan"),
    (re.compile(r"\b(gratitude|thankful)\b", re.I), "gratitude_reflection"),
    (re.compile(r"\b(visuali[sz]ation|calm\s+place|safe\s+place)\b", re.I), "calming_visualization"),
]

_CHOICE_VENT = re.compile(r"\b(vent|talk\s+it\s+through|just\s+listen|talk\s+about\s+it)\b", re.I)
_CHOICE_EXERCISE = re.compile(r"\b(exercise|calm\s+down|mindfulness|meditat)\b", re.I)
_CHOICE_STEP = re.compile(r"\b(next\s+step|advice|motivat|help\s+me\s+plan|what\s+should\s+i\s+do|small\s+step)\b", re.I)
_REFLECTION_REQ = re.compile(r"\b(journal|reflect|reflection\s+prompt|prompt)\b", re.I)


def _detect_reflection(message: str) -> Optional[str]:
    for pattern, _, reflection in _EMOTION_KEYWORDS:
        if pattern.search(message):
            return reflection
    return None


def generate_fallback_reply(
    message: str,
    history: Optional[List[Dict[str, str]]] = None,
    active_exercise: Optional[str] = None,
    exercise_step: int = 0,
) -> Tuple[str, Optional[str], int]:
    """Generate a warm, rule-aligned fallback reply plus updated exercise state."""
    text = (message or "").strip()
    history = history or []

    if _CREATOR_HINGLISH_PATTERN.search(text):
        return (
            "Main Empathy Bot hoon, aur mujhe Aditya Virkar ne banaya hai. "
            "Main ek AI companion hoon jo emotional support, mindfulness exercises, aur gentle motivation ke liye yahan hoon. "
            "Aaj aap kaisa feel kar rahe hain?"
        , None, 0)

    if _CREATOR_EN_PATTERN.search(text):
        return (
            "I am Empathy Bot, created by Aditya Virkar. "
            "I'm an AI companion here to listen warmly, guide mindfulness exercises, and support you gently. "
            "How are you feeling right now?"
        , None, 0)

    if _AI_IDENTITY_PATTERN.search(text):
        return (
            "I'm Empathy Bot—an AI companion here to listen, offer calm breathing or grounding exercises, and support you gently. "
            "I'm not a therapist or a doctor, and I can't diagnose, treat, or replace professional care, though I'm always here as a supportive space. "
            "How are you feeling right now, and what kind of support would feel most helpful?",
            None,
            0,
        )

    # Check if user explicitly asks for a specific exercise
    for pattern, ex_key in _EXERCISE_REQUEST_PATTERNS:
        if pattern.search(text):
            ex = EXERCISES[ex_key]
            reply = (
                f"I'd love to guide you through {ex.title} one gentle step at a time. "
                f"{ex.steps[0]}"
            )
            return reply, ex_key, 1

    # Continue an active exercise if one is underway
    if active_exercise and active_exercise in EXERCISES:
        ex = EXERCISES[active_exercise]
        if re.search(r"\b(stop|pause|enough|exit|cancel|different)\b", text, re.I):
            return (
                "Of course, we can pause that anytime. There's zero rush—would you rather just talk things through, or rest for a moment?",
                None,
                0,
            )
        if exercise_step < len(ex.steps):
            reflection = _detect_reflection(text)
            prefix = f"{reflection} " if reflection else "Thank you for staying with this. "
            reply = f"{prefix}{ex.steps[exercise_step]}"
            return reply, active_exercise, exercise_step + 1
        return f"You made it all the way through {ex.title}. {ex.closing}", None, 0

    if _REFLECTION_REQ.search(text):
        idx = len(history) % len(REFLECTION_PROMPTS)
        return (
            f"Here's a gentle reflection question you can take at your own pace: {REFLECTION_PROMPTS[idx]}",
            None,
            0,
        )

    if _CHOICE_EXERCISE.search(text):
        return (
            "We can keep it really simple and gentle. Would you like to try Box Breathing (4-4-4-4), 5-4-3-2-1 grounding, or a short body scan?",
            None,
            0,
        )

    if _CHOICE_STEP.search(text):
        return (
            "Let's shrink things down so it feels light—you don't have to solve everything today. "
            "Just showing up and checking in with yourself already takes real strength. "
            "What is one tiny, 5-minute step that would feel doable right now?",
            None,
            0,
        )

    if _CHOICE_VENT.search(text):
        return (
            "I'm listening, and you can let it out without worrying about fixing anything yet. "
            "What's been weighing on you the most?",
            None,
            0,
        )

    reflection = _detect_reflection(text)
    if reflection:
        return (
            f"{reflection} You don't have to rush past how this feels. "
            "Would you like to talk it through, try a short calming exercise, or think about a small next step?",
            None,
            0,
        )

    return (
        "Thank you for sharing that with me—I hear that this has been sitting on your mind. "
        "Your feelings make sense, and we can take this at whatever pace feels right for you. "
        "Would you like to talk it through, try a short calming exercise, or think about a small next step?",
        None,
        0,
    )


def generate_gentle_closing(history: Optional[List[Dict[str, str]]] = None) -> str:
    """Create a warm closing message highlighting a positive action or strength."""
    user_messages = [m.get("content", "") for m in (history or []) if m.get("role") == "user" and m.get("content")]
    if user_messages:
        return (
            "Before you head off, I want to acknowledge that taking time to check in with yourself and put your feelings into words took real care and courage today. "
            "Be gentle with yourself for the rest of the day, and remember you can come back anytime you want a quiet space to talk."
        )
    return (
        "Thank you for stopping by today. Even pausing for a moment to check in counts, "
        "and you're always welcome back anytime you need a calm place to breathe or talk."
    )
