"""Local HTTP server serving Empathy Bot's REST API and static frontend."""

from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from typing import Any, Dict, Tuple

from . import close_conversation, process_chat_turn
from .exercises import get_exercise, list_exercises
from .llm import load_dotenv, resolve_provider_config
from .prompts import REFLECTION_PROMPTS, WELCOME_MESSAGE, get_daily_quote

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
_FEEDBACK_LOG = []


class EmpathyRequestHandler(SimpleHTTPRequestHandler):
    """Serve static frontend assets and JSON API endpoints."""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def log_message(self, format: str, *args: Any) -> None:
        """Keep server logs concise."""
        return

    def _send_json(self, status: int, payload: Dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Tuple[Dict[str, Any], bool]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return {}, False
        if length <= 0:
            return {}, True
        if length > 1_000_000:
            return {}, False
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return {}, False
        if not isinstance(parsed, dict):
            return {}, False
        return parsed, True

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            cfg = resolve_provider_config()
            self._send_json(
                HTTPStatus.OK,
                {
                    "status": "ok",
                    "welcome": WELCOME_MESSAGE,
                    "provider": cfg.provider,
                    "model": cfg.model,
                    "has_api_key": cfg.has_api_key,
                    "exercises": list_exercises(),
                    "reflection_prompts": REFLECTION_PROMPTS,
                    "daily_quote": get_daily_quote(),
                },
            )
            return

        if path == "/api/quote":
            self._send_json(HTTPStatus.OK, get_daily_quote())
            return

        if path == "/api/exercises":
            self._send_json(HTTPStatus.OK, {"exercises": list_exercises()})
            return

        if path == "/":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:
        path = self.path.split("?", 1)[0]
        body, valid = self._read_json_body()
        if not valid:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON request body."})
            return

        if path == "/api/chat":
            message = str(body.get("message", "")).strip()
            if not message:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Message cannot be empty."})
                return
            history = body.get("history") if isinstance(body.get("history"), list) else []
            active_exercise = body.get("active_exercise")
            exercise_step = int(body.get("exercise_step") or 0)
            provider = body.get("provider")
            api_key = body.get("api_key")
            mood = body.get("mood")
            language = body.get("language")

            result = process_chat_turn(
                message=message,
                history=history,
                active_exercise=active_exercise,
                exercise_step=exercise_step,
                provider_override=provider,
                api_key_override=api_key,
                mood=str(mood).strip() if mood else None,
                language=str(language).strip() if language else None,
            )
            self._send_json(HTTPStatus.OK, result)
            return

        if path == "/api/feedback":
            rating = str(body.get("rating", "")).strip().lower()
            if rating not in ("up", "down"):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Rating must be 'up' or 'down'."})
                return
            _FEEDBACK_LOG.append({"rating": rating, "message_id": str(body.get("message_id", ""))})
            if len(_FEEDBACK_LOG) > 500:
                del _FEEDBACK_LOG[0]
            self._send_json(HTTPStatus.OK, {"status": "ok", "rating": rating})
            return

        if path == "/api/exercise/start":
            key = str(body.get("key", "")).strip()
            ex = get_exercise(key)
            if not ex:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Exercise not found."})
                return
            self._send_json(
                HTTPStatus.OK,
                {
                    "key": ex.key,
                    "title": ex.title,
                    "reply": f"Let's take {ex.title} slowly together. {ex.steps[0]}",
                    "active_exercise": ex.key,
                    "exercise_step": 1,
                    "total_steps": len(ex.steps),
                },
            )
            return

        if path == "/api/close":
            history = body.get("history") if isinstance(body.get("history"), list) else []
            provider = body.get("provider")
            api_key = body.get("api_key")
            language = body.get("language")
            result = close_conversation(
                history=history,
                provider_override=provider,
                api_key_override=api_key,
                language=str(language).strip() if language else None,
            )
            self._send_json(HTTPStatus.OK, result)
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})


def run_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Start the Empathy Bot web server."""
    load_dotenv()
    resolved_port = int(os.environ.get("PORT", port))
    resolved_host = os.environ.get("HOST", host)
    server = ThreadingHTTPServer((resolved_host, resolved_port), EmpathyRequestHandler)
    print(f"Empathy Bot is running at http://{resolved_host}:{resolved_port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Empathy Bot gently. Take care!")
    finally:
        server.server_close()
