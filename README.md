# Empathy Bot 🌿

**Created by Aditya Virkar**

A calm, ChatGPT-style compassionate AI companion web app offering emotional support, step-by-step guided mindfulness exercises, mood check-ins, and highest-priority crisis guardrails.

Built with **Python 3.12 standard library** and **vanilla HTML/CSS/JS** — zero external npm packages, frameworks, or CDN dependencies required.

## Screenshots / UI Overview

- **Empty State (Dark Mode Default):** Centered Empathy Bot emblem, *"How are you feeling today?"*, 5 mood check-in chips (`😊 😐 😔 😰 😡`), 4 quick-start cards, a daily motivational quote card, and a 7-day SVG mood history chart.
- **Conversation View:** Centered `760px` ChatGPT-style stream — plain-text bot rows with `🌿` avatar, word-by-word streaming, safe markdown rendering, and `Copy / Regenerate / 👍 / 👎` actions; user messages in soft right-aligned bubbles.
- **Inline Mindfulness & Safety Cards:** Interactive `4-4-4-4` Box Breathing circle (Start / Pause / Stop), step-by-step `5-4-3-2-1` Grounding card, and a high-priority Crisis Support card with clickable `tel:14416` / `tel:18008914416` Tele-MANAS links.

*(To capture screenshots locally, run `python app.py` and open `http://127.0.0.1:8000` in Dark or Light mode.)*

## Setup Steps

1. **Optional — Add a Free API Key (Recommended: Google Gemini):**
   - Get a free key at [Google AI Studio](https://aistudio.google.com/apikey) (no credit card required) or [Groq Console](https://console.groq.com/keys).
   - Copy `.env.example` to `.env` and add your key:
     ```powershell
     Copy-Item .env.example .env
     ```
     Then set `GEMINI_API_KEY=...` (or `GROQ_API_KEY=...`) inside `.env`.
   - You can also enter a key directly in the app via **API Setup** in the bottom-left sidebar.
   - Without an API key, Empathy Bot automatically uses its built-in **Local Compassion Engine**.

2. **Start the Server:**
   ```powershell
   python app.py
   ```
   Open **http://127.0.0.1:8000** in your browser.

3. **Run Automated Tests:**
   ```powershell
   python -m unittest discover -s tests -v
   ```

## Deploying to Netlify

The repository includes [netlify.toml](netlify.toml) (`publish = "static"`), so Netlify automatically serves `static/index.html` at `/`.

When hosted statically on Netlify (without the Python server), Empathy Bot automatically switches to its built-in **Browser Compassion Mode** (`static/local_engine.js`) with full crisis safety guardrails and optional direct **Google Gemini / Groq** API support via **API Setup** in the sidebar.
- In Netlify site settings, leave **Build command** empty and ensure **Publish directory** is `static` (auto-detected from `netlify.toml`).

## Architecture Diagram

```text
+-------------------------------------------------------------------+
|                   Browser (static/index.html + app.js)            |
|  - ChatGPT-style dark/light UI, streaming reveal, markdown        |
|  - localStorage: chats, rename/delete, 7-day SVG mood history     |
|  - Inline cards: 4-4-4-4 breathing, 5-4-3-2-1 grounding, crisis   |
+---------------------------------+---------------------------------+
                                  | HTTP + JSON (127.0.0.1:8000)
                                  v
+-------------------------------------------------------------------+
|               Python stdlib Server (empathy_bot/server.py)        |
|  GET  /api/health  /api/quote  /api/exercises  /* (static)        |
|  POST /api/chat    /api/exercise/start  /api/close  /api/feedback |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|             Coordinator (empathy_bot/__init__.py)                 |
|                                                                   |
|  1. safety.py (HIGHEST PRIORITY)                                  |
|     - English + Hindi + Hinglish crisis/self-harm/abuse patterns  |
|     - Medical & dependency boundary checks                        |
|     - Crisis => stops exercises & returns Tele-MANAS 14416        |
|                          | (if safe)                              |
|                          v                                        |
|  2. llm.py (Gemini / Groq free-tier REST)  --fallback-->          |
|     fallback.py + exercises.py + prompts.py                       |
+-------------------------------------------------------------------+
```

## Limitations

- **Not Medical or Clinical Care:** Empathy Bot is an AI companion, not a therapist or doctor. It cannot diagnose conditions, prescribe medication, or replace real-world human relationships and emergency services.
- **Keyword-Based Safety Gate:** `safety.py` catches explicit English, Hindi, and Hinglish crisis/medical/dependency patterns deterministically before LLM calls, while subtle or heavily coded expressions still rely on the system prompt when using an LLM.
- **Offline Fallback Language Scope:** When running without an external Gemini/Groq API key, the built-in `fallback.py` engine replies primarily in English; full English/Hindi/Hinglish matching works best with a free Gemini or Groq API key configured.
- **Local Browser Storage:** Chat history and 7-day mood check-ins live in browser `localStorage` on your current device and are not synced across browsers.

## Author

**Aditya Virkar** — [https://github.com/adityavirkar-wq](https://github.com/adityavirkar-wq)
