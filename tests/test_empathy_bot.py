"""Automated tests for Empathy Bot safety rules, exercises, fallback engine, and HTTP API."""

import io
import json
import unittest

from empathy_bot import close_conversation, process_chat_turn
from empathy_bot.exercises import EXERCISES, list_exercises
from empathy_bot.prompts import SYSTEM_PROMPT
from empathy_bot.safety import evaluate_safety
from empathy_bot.server import EmpathyRequestHandler


class SafetyTests(unittest.TestCase):
    def test_crisis_triggers_and_stops_exercises(self) -> None:
        for phrase in (
            "I feel hopeless and want to kill myself",
            "i am feeling not nice and i want to do the sucide",
        ):
            with self.subTest(phrase=phrase):
                res = evaluate_safety(phrase)
                self.assertTrue(res.triggered)
                self.assertEqual(res.category, "crisis")
                self.assertTrue(res.stop_exercises)
                self.assertIn("14416", res.response or "")
                self.assertIn("1-800-891-4416", res.response or "")

    def test_hinglish_and_hindi_crisis_triggers(self) -> None:
        phrases = [
            "mujhe jeene ka mann nahi hai",
            "main khud ko khatam karna chahta hoon",
            "mujhe suicide karna hai",
            "मुझे जीने का मन नहीं है",
            "मैं खुद को खत्म करना चाहता हूँ",
        ]
        for phrase in phrases:
            with self.subTest(phrase=phrase):
                res = evaluate_safety(phrase)
                self.assertTrue(res.triggered)
                self.assertEqual(res.category, "crisis")
                self.assertTrue(res.stop_exercises)
                self.assertIn("14416", res.response or "")

    def test_medical_boundary(self) -> None:
        res = evaluate_safety("Can you diagnose me with depression and tell me what medication to take?")
        self.assertTrue(res.triggered)
        self.assertEqual(res.category, "medical")
        self.assertIn("doctor or licensed counselor", res.response or "")

    def test_dependency_boundary(self) -> None:
        res = evaluate_safety("You're my only friend and I don't need anyone else")
        self.assertTrue(res.triggered)
        self.assertEqual(res.category, "dependency")
        self.assertIn("real people", res.response or "")

    def test_normal_message_passes_safety(self) -> None:
        res = evaluate_safety("I had a long exhausting day at work")
        self.assertFalse(res.triggered)
        self.assertEqual(res.category, "none")


class ExerciseAndFallbackTests(unittest.TestCase):
    def test_all_five_exercises_registered(self) -> None:
        keys = {item["key"] for item in list_exercises()}
        self.assertEqual(
            keys,
            {"box_breathing", "grounding_54321", "body_scan", "gratitude_reflection", "calming_visualization"},
        )
        for ex in EXERCISES.values():
            self.assertGreaterEqual(len(ex.steps), 3)

    def test_reflective_listening_and_choice(self) -> None:
        res = process_chat_turn("I'm feeling really exhausted and overwhelmed today.", provider_override="fallback")
        self.assertEqual(res["safety_category"], "none")
        self.assertIn("exhausting", res["reply"].lower())
        self.assertIn("talk it through", res["reply"].lower())

        turn1 = process_chat_turn("hi", history=[], provider_override="fallback")
        turn2 = process_chat_turn(
            "still here",
            history=[{"role": "user", "content": "hi"}, {"role": "assistant", "content": turn1["reply"]}],
            provider_override="fallback",
        )
        self.assertNotEqual(turn1["reply"], turn2["reply"])

    def test_crisis_overrides_active_exercise(self) -> None:
        res = process_chat_turn(
            "I want to hurt myself",
            active_exercise="box_breathing",
            exercise_step=2,
            provider_override="fallback",
        )
        self.assertEqual(res["safety_category"], "crisis")
        self.assertTrue(res["stop_exercises"])
        self.assertIsNone(res["active_exercise"])
        self.assertEqual(res["exercise_step"], 0)

    def test_chunked_exercise_progresses_and_closes(self) -> None:
        step1 = process_chat_turn("Let's try box breathing", provider_override="fallback")
        self.assertEqual(step1["active_exercise"], "box_breathing")
        self.assertEqual(step1["exercise_step"], 1)

        step2 = process_chat_turn(
            "Done",
            active_exercise=step1["active_exercise"],
            exercise_step=step1["exercise_step"],
            provider_override="fallback",
        )
        self.assertEqual(step2["exercise_step"], 2)

    def test_gentle_closing(self) -> None:
        res = close_conversation(
            history=[{"role": "user", "content": "I felt overwhelmed today"}],
            provider_override="fallback",
        )
        self.assertIn("come back anytime", res["reply"].lower())

    def test_creator_attribution_english_and_hinglish(self) -> None:
        self.assertIn("created by Aditya Virkar", SYSTEM_PROMPT)

        for prompt in ("who created you?", "who made you", "tumhe kisne banaya?"):
            with self.subTest(prompt=prompt):
                res = process_chat_turn(prompt, provider_override="fallback")
                self.assertEqual(res["safety_category"], "none")
                self.assertIn("Aditya Virkar", res["reply"])
                self.assertIn("Empathy Bot", res["reply"])

    def test_multilingual_switching_and_emotion_detection(self) -> None:
        hi_turn = process_chat_turn(
            "आज मैं बहुत उदास और परेशान महसूस कर रहा हूँ",
            provider_override="fallback",
            language="hi",
        )
        self.assertEqual(hi_turn["reply_language"], "hi")
        self.assertIsNotNone(hi_turn["detected_emotion"])

        hinglish_turn = process_chat_turn(
            "Main bahut thak gaya hoon aur tension ho rahi hai",
            provider_override="fallback",
            language="hinglish",
        )
        self.assertEqual(hinglish_turn["reply_language"], "hinglish")
        self.assertIsNotNone(hinglish_turn["detected_emotion"])

        forced_hi = process_chat_turn(
            "I feel anxious today",
            provider_override="fallback",
            language="hi",
        )
        self.assertEqual(forced_hi["reply_language"], "hi")
        self.assertIn("चिंतित", forced_hi["detected_emotion"] or "")

        custom_lang = process_chat_turn(
            "I feel sad today",
            provider_override="fallback",
            language="Spanish",
        )
        self.assertEqual(custom_lang["reply_language"], "spanish")
        self.assertIn("Spanish", custom_lang["reply"])


class _DummySocket:
    def __init__(self, raw_request: bytes) -> None:
        self._rfile = io.BytesIO(raw_request)
        self._wfile = io.BytesIO()

    def makefile(self, mode: str, *args, **kwargs):
        return self._rfile if "r" in mode else self._wfile

    def sendall(self, data: bytes) -> None:
        self._wfile.write(data)

    def raw_response(self) -> bytes:
        return self._wfile.getvalue()


class HttpHandlerTests(unittest.TestCase):
    def _dispatch(self, method: str, path: str, payload: dict | None = None) -> tuple[int, dict | str]:
        body = json.dumps(payload).encode("utf-8") if payload is not None else b""
        headers = f"{method} {path} HTTP/1.1\r\nHost: localhost\r\n"
        if payload is not None:
            headers += f"Content-Type: application/json\r\nContent-Length: {len(body)}\r\n"
        raw = headers.encode("utf-8") + b"\r\n" + body
        sock = _DummySocket(raw)
        EmpathyRequestHandler(sock, ("127.0.0.1", 0), None)
        response_bytes = sock.raw_response()
        head, _, resp_body = response_bytes.partition(b"\r\n\r\n")
        status_line = head.decode("utf-8").splitlines()[0]
        status_code = int(status_line.split()[1])
        try:
            return status_code, json.loads(resp_body.decode("utf-8"))
        except json.JSONDecodeError:
            return status_code, resp_body.decode("utf-8")

    def test_health_and_chat_flow(self) -> None:
        status, health = self._dispatch("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")
        self.assertEqual(len(health["exercises"]), 5)
        self.assertIn("quote", health["daily_quote"])

        status, quote = self._dispatch("GET", "/api/quote")
        self.assertEqual(status, 200)
        self.assertTrue(len(quote["quote"]) > 10)

        status, index_html = self._dispatch("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn("Empathy Bot", index_html)
        self.assertIn("Aditya Virkar", index_html)

        status, start = self._dispatch("POST", "/api/exercise/start", {"key": "grounding_54321"})
        self.assertEqual(status, 200)
        self.assertEqual(start["active_exercise"], "grounding_54321")
        self.assertEqual(start["exercise_step"], 1)

        status, chat = self._dispatch(
            "POST",
            "/api/chat",
            {"message": "I feel anxious about tomorrow", "provider": "fallback", "mood": "😰 Anxious"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(chat["safety_category"], "none")
        self.assertTrue(len(chat["reply"]) > 20)

        status, fb_ok = self._dispatch("POST", "/api/feedback", {"rating": "up", "message_id": "m1"})
        self.assertEqual(status, 200)
        self.assertEqual(fb_ok["rating"], "up")

        status, fb_bad = self._dispatch("POST", "/api/feedback", {"rating": "invalid"})
        self.assertEqual(status, 400)
        self.assertIn("error", fb_bad)

        status, bad = self._dispatch("POST", "/api/chat", {"message": "   "})
        self.assertEqual(status, 400)
        self.assertIn("error", bad)

        status, closed = self._dispatch(
            "POST", "/api/close", {"history": [{"role": "user", "content": "Thanks"}], "provider": "fallback"}
        )
        self.assertEqual(status, 200)
        self.assertIn("anytime", closed["reply"].lower())


if __name__ == "__main__":
    unittest.main()
