"""LLM provider integrations (free-tier Gemini and Groq APIs) with automatic fallback."""

from dataclasses import dataclass
import json
import os
from typing import Dict, List, Optional
import urllib.error
import urllib.request

from .prompts import SYSTEM_PROMPT


@dataclass
class ProviderConfig:
    """Active LLM configuration resolved from environment variables or request overrides."""

    provider: str  # "gemini", "groq", or "fallback"
    model: str
    has_api_key: bool


def load_dotenv(env_path: str = ".env") -> None:
    """Load simple KEY=VALUE pairs from a local .env file without overwriting set env vars."""
    if not os.path.exists(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


def resolve_provider_config(
    override_provider: Optional[str] = None,
    override_api_key: Optional[str] = None,
) -> ProviderConfig:
    """Determine which free API provider is active."""
    gemini_key = (override_api_key if override_provider == "gemini" else None) or os.environ.get("GEMINI_API_KEY", "").strip()
    groq_key = (override_api_key if override_provider == "groq" else None) or os.environ.get("GROQ_API_KEY", "").strip()

    preferred = (override_provider or os.environ.get("EMPATHY_PROVIDER", "")).strip().lower()

    if preferred == "groq" and groq_key:
        return ProviderConfig("groq", os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile"), True)
    if preferred == "gemini" and gemini_key:
        return ProviderConfig("gemini", os.environ.get("GEMINI_MODEL", "gemini-2.5-flash"), True)
    if preferred == "fallback":
        return ProviderConfig("fallback", "local-compassion-engine", False)

    if gemini_key:
        return ProviderConfig("gemini", os.environ.get("GEMINI_MODEL", "gemini-2.5-flash"), True)
    if groq_key:
        return ProviderConfig("groq", os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile"), True)
    return ProviderConfig("fallback", "local-compassion-engine", False)


def _post_json(url: str, payload: Dict, headers: Dict[str, str], timeout: int = 25) -> Dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def call_gemini(
    message: str,
    history: List[Dict[str, str]],
    api_key: str,
    model: str = "gemini-2.5-flash",
) -> str:
    """Call Google Gemini generateContent REST API using a free-tier AI Studio key."""
    contents = []
    for turn in history[-12:]:
        role = "model" if turn.get("role") == "assistant" else "user"
        text = (turn.get("content") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 350,
        },
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    data = _post_json(
        url,
        payload,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
    )
    candidates = data.get("candidates") or []
    if not candidates:
        raise ValueError("Gemini API returned no candidates.")
    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(p.get("text", "") for p in parts).strip()
    if not text:
        raise ValueError("Gemini API returned an empty response.")
    return text


def call_groq(
    message: str,
    history: List[Dict[str, str]],
    api_key: str,
    model: str = "llama-3.3-70b-versatile",
) -> str:
    """Call Groq OpenAI-compatible chat completions API using a free-tier Groq key."""
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for turn in history[-12:]:
        role = "assistant" if turn.get("role") == "assistant" else "user"
        content = (turn.get("content") or "").strip()
        if content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message})

    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 350,
    }
    data = _post_json(
        "https://api.groq.com/openai/v1/chat/completions",
        payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
    )
    choices = data.get("choices") or []
    if not choices:
        raise ValueError("Groq API returned no choices.")
    text = (choices[0].get("message", {}).get("content") or "").strip()
    if not text:
        raise ValueError("Groq API returned an empty response.")
    return text
