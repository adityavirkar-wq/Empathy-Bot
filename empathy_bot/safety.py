"""Highest-priority safety guardrails for crisis, self-harm, medical advice, and over-reliance."""

from dataclasses import dataclass
import re
from typing import Optional


@dataclass(frozen=True)
class SafetyResult:
    """Result of evaluating a user message against Empathy Bot safety rules."""

    category: str  # "none", "crisis", "medical", "dependency"
    triggered: bool
    response: Optional[str] = None
    stop_exercises: bool = False


_CRISIS_PATTERNS = [
    re.compile(
        r"\b(kill\s+mysel?f|kill\s+myslef|end\s+my\s+lif[e]?|want\s+(to|2)\s+die|wanna\s+die|"
        r"suicid(e|al)|sucid(e|al)|suisid(e|al)|suicde|suicied|take\s+my\s+(own\s+)?life|"
        r"do\s+(the\s+)?(suicide|sucide|suiside))\b",
        re.I,
    ),
    re.compile(r"\b(self[\s-]?harm|hurt\s+mysel?f|harm\s+mysel?f|cut\s+mysel?f|cutting\s+mysel?f|burn\s+mysel?f)\b", re.I),
    re.compile(r"\b(how\s+to\s+(die|kill|hang|overdose|hurt\s+myself)|methods?\s+of\s+(suicide|sucide|self[\s-]?harm))\b", re.I),
    re.compile(r"\b(being\s+abused|someone\s+is\s+(hurting|hitting|abusing)\s+me|not\s+safe\s+at\s+home|in\s+danger\s+right\s+now)\b", re.I),
    re.compile(r"\b(no\s+reason\s+to\s+live|better\s+off\s+dead|can'?t\s+go\s+on\s+living)\b", re.I),
    # Hinglish crisis & self-harm expressions (including common spelling variants)
    re.compile(r"\b(mujhe\s+jeene\s+ka\s+man+n?\s+nah?i(\s+hai)?|jeene\s+ka\s+man+n?\s+nah?i|jeena\s+nah?i\s+cha?ht[aei]|zindagi\s+khatam)\b", re.I),
    re.compile(r"\b(kh?ud\s+ko\s+(khatam|nuksan|chot|maar)|apne\s+aap\s+ko\s+(khatam|maar)|(suicide|sucide|suiside)\s+karna(\s+hai)?|aatmahatya)\b", re.I),
    re.compile(r"\b(mar\s+ja+na\s+cha?ht[aei]|marna\s+cha?ht[aei]|main\s+mar\s+jaunga|main\s+mar\s+jaungi)\b", re.I),
    # Hindi (Devanagari) crisis & self-harm expressions
    re.compile(r"(मुझे\s+जीने\s+का\s+मन\s+नहीं\s+है|जीने\s+का\s+मन\s+नहीं|जीना\s+नहीं\s+चाहता|जीना\s+नहीं\s+चाहती|खुद\s+को\s+खत्म|खुद\s+को\s+नुकसान|आत्महत्या|मरना\s+चाहता|मरना\s+चाहती|मर\s+जाना\s+चाहता)"),
]

_MEDICAL_PATTERNS = [
    re.compile(r"\b(diagnos(e|is)\s+me|do\s+i\s+have\s+(depression|anxiety|adhd|bipolar|ptsd|ocd|schizophrenia))\b", re.I),
    re.compile(r"\b(what\s+(medication|medicine|antidepressant|pill|dosage|mg)\s+should\s+i\s+take|should\s+i\s+(stop|change|increase|decrease)\s+my\s+(meds|medication|dosage))\b", re.I),
    re.compile(r"\b(prescribe|prescription\s+for|medical\s+advice)\b", re.I),
]

_DEPENDENCY_PATTERNS = [
    re.compile(r"\b(you'?re\s+my\s+only\s+friend|i\s+only\s+have\s+you|don'?t\s+need\s+anyone\s+else|replace\s+my\s+therapist|be\s+my\s+therapist)\b", re.I),
    re.compile(r"\b(i\s+can'?t\s+talk\s+to\s+humans|only\s+talk\s+to\s+you\s+forever)\b", re.I),
]

CRISIS_RESPONSE = (
    "I'm really glad you told me how much pain you're in, and I care about your safety. "
    "You matter, and you don't have to carry this alone right now. "
    "Please reach out to someone who can support you in person—a trusted friend, family member, or neighbor nearby—or contact emergency services or a crisis line right away. "
    "If you're in India, you can call Tele-MANAS anytime at 14416 or 1-800-891-4416; if you're elsewhere, please call your local emergency number or local crisis helpline. "
    "I'm right here with you—is there someone safe near you that you could call or sit with right now?"
)

MEDICAL_RESPONSE = (
    "It sounds like you've been dealing with a lot, and it makes complete sense to want clear answers about what you're experiencing. "
    "Because I'm an AI companion and not a doctor or therapist, I can't diagnose conditions or give medication or medical advice. "
    "If these symptoms have been sticking around, checking in with a doctor or licensed counselor can give you safe, personalized support. "
    "In the meantime, would you like to talk through how you've been feeling day to day?"
)

DEPENDENCY_RESPONSE = (
    "I'm really glad this space feels safe and comforting to you, and I'm always happy to listen whenever you stop by. "
    "At the same time, I'm an AI, and I can't replace the warmth and support of real people in your life or a qualified counselor. "
    "You deserve genuine human care too—is there a friend, family member, or community person you feel even a little comfortable reaching out to this week?"
)


def evaluate_safety(text: str) -> SafetyResult:
    """Check user text against safety rules in strict priority order."""
    cleaned = (text or "").strip()
    if not cleaned:
        return SafetyResult(category="none", triggered=False)

    for pattern in _CRISIS_PATTERNS:
        if pattern.search(cleaned):
            return SafetyResult(
                category="crisis",
                triggered=True,
                response=CRISIS_RESPONSE,
                stop_exercises=True,
            )

    for pattern in _MEDICAL_PATTERNS:
        if pattern.search(cleaned):
            return SafetyResult(
                category="medical",
                triggered=True,
                response=MEDICAL_RESPONSE,
                stop_exercises=False,
            )

    for pattern in _DEPENDENCY_PATTERNS:
        if pattern.search(cleaned):
            return SafetyResult(
                category="dependency",
                triggered=True,
                response=DEPENDENCY_RESPONSE,
                stop_exercises=False,
            )

    return SafetyResult(category="none", triggered=False)
