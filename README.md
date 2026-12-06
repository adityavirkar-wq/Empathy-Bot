<div align="center">

# 🌿 Empathy Bot

**Created by Aditya Virkar**

**A calm, compassionate AI companion for emotional support, guided mindfulness, and mood check-ins, with crisis safety built in as the top priority.**

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-zero-2ea44f)
![Frontend](https://img.shields.io/badge/frontend-vanilla%20HTML%2FCSS%2FJS-F7DF1E?logo=javascript&logoColor=black)
![Deploy](https://img.shields.io/badge/deploy-Netlify-00C7B7?logo=netlify&logoColor=white)
![AI](https://img.shields.io/badge/AI-Gemini%20%7C%20Groq%20%7C%20Offline-8E75B2)

*Built with the Python 3.12 standard library and vanilla web tech. No npm packages, no frameworks, no CDNs.*

[Features](#-features) · [Quick Start](#-quick-start) · [Deploy](#-deploying-to-netlify) · [Architecture](#-architecture) · [Safety](#-safety-first) · [Limitations](#-limitations)

</div>

---

## ✨ Features

| | Feature | What you get |
|---|---|---|
| 💬 | **ChatGPT-style chat** | Centered 760px stream, word-by-word streaming, safe markdown rendering, and `Copy` / `Regenerate` / 👍 / 👎 actions |
| 🙂 | **Mood check-ins** | Five one-tap moods (😊 😐 😔 😰 😡) with a 7-day SVG mood history chart |
| 🧘 | **Guided mindfulness** | Interactive **4-4-4-4 Box Breathing** circle (Start / Pause / Stop) and a step-by-step **5-4-3-2-1 Grounding** card |
| 🛟 | **Crisis guardrails** | Highest-priority safety layer with clickable Tele-MANAS helplines |
| 🌐 | **Multilingual safety** | English, Hindi, and Hinglish crisis pattern detection |
| 🌙 | **Dark & light themes** | Dark by default, with a quick toggle |
| 💌 | **Daily quote** | A gentle motivational quote card on the home screen |
| 🔌 | **Works offline** | Built-in Local Compassion Engine runs with no API key at all |

## 🖼️ UI Overview

<details open>
<summary><b>Empty state (dark mode default)</b></summary>

The Empathy Bot emblem, a warm *"How are you feeling today?"*, five mood chips, four quick-start cards, a daily quote card, and your 7-day mood chart.
</details>

<details>
<summary><b>Conversation view</b></summary>

Bot replies appear as plain-text rows with a `🌿` avatar and stream in word by word. Your messages sit in soft right-aligned bubbles.
</details>

<details>
<summary><b>Inline mindfulness & safety cards</b></summary>

- Interactive `4-4-4-4` Box Breathing circle
- Step-by-step `5-4-3-2-1` Grounding card
- Crisis Support card with tappable `tel:14416` and `tel:18008914416` links
</details>

> 📸 To capture screenshots, run `python app.py`, open `http://127.0.0.1:8000`, and switch between Dark and Light mode.

---

## 🚀 Quick Start

### 1. Add a free API key *(optional, recommended)*

Empathy Bot works out of the box, but a free key unlocks richer, more natural conversations.

- Get a key from [Google AI Studio](https://aistudio.google.com/apikey) (Gemini, no credit card needed) or the [Groq Console](https://console.groq.com/keys).
- Copy the example env file:

  ```powershell
  Copy-Item .env.example .env
  ```

- Open `.env` and set `GEMINI_API_KEY=...` (or `GROQ_API_KEY=...`).

> 💡 **Prefer not to edit files?** Paste your key into **API Setup** in the bottom-left sidebar.
> **No key at all?** The built-in **Local Compassion Engine** takes over automatically.

### 2. Start the server

```powershell
python app.py
```

Then open **http://127.0.0.1:8000** 🎉

### 3. Run the tests

```powershell
python -m unittest discover -s tests -v
```

---

## ☁️ Deploying to Netlify

The repo includes [`netlify.toml`](netlify.toml) with `publish = "static"`, so Netlify serves `static/index.html` at `/` automatically.

| Setting | Value |
|---|---|
| Build command | *(leave empty)* |
| Publish directory | `static` *(auto-detected from `netlify.toml`)* |

When hosted statically without the Python server, Empathy Bot switches to **Browser Compassion Mode** (`static/local_engine.js`). You keep the full crisis safety guardrails, plus optional direct **Gemini / Groq** support via **API Setup** in the sidebar.

---

## 🏗️ Architecture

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

### Module guide

| File | Role |
|---|---|
| `app.py` | Entry point that starts the server |
| `empathy_bot/server.py` | Stdlib HTTP server and API routes |
| `empathy_bot/__init__.py` | Coordinator that routes every message |
| `empathy_bot/safety.py` | Deterministic crisis, medical, and dependency checks |
| `empathy_bot/llm.py` | Gemini / Groq REST client |
| `empathy_bot/fallback.py` | Offline Local Compassion Engine |
| `empathy_bot/exercises.py` | Breathing and grounding exercise logic |
| `empathy_bot/prompts.py` | System prompts |
| `static/` | Frontend, including `local_engine.js` for Browser Compassion Mode |
| `tests/` | Automated test suite |

---

## 🛟 Safety First

Every message passes through `safety.py` **before** any LLM is called. If a crisis is detected, active exercises stop immediately and the user is shown support resources instead of a generated reply.

| Helpline | Number |
|---|---|
| **Tele-MANAS** (India, 24/7) | [`14416`](tel:14416) or [`1-800-891-4416`](tel:18008914416) |

> If you or someone you know is in immediate danger, please contact your local emergency services right away.

---

## ⚠️ Limitations

- **Not medical or clinical care.** Empathy Bot is an AI companion, not a therapist or doctor. It can't diagnose conditions, prescribe medication, or replace real-world relationships and emergency services.
- **Keyword-based safety gate.** `safety.py` deterministically catches explicit English, Hindi, and Hinglish crisis, medical, and dependency patterns before any LLM call. Subtle or heavily coded expressions still rely on the system prompt when an LLM is in use.
- **Offline language scope.** Without a Gemini/Groq key, the built-in `fallback.py` engine replies mainly in English. Full English/Hindi/Hinglish matching works best with a free API key configured.
- **Local browser storage.** Chat history and 7-day mood check-ins live in your browser's `localStorage` on this device and don't sync across browsers.

---

## Author

**Aditya Virkar** — [https://github.com/adityavirkar-wq](https://github.com/adityavirkar-wq)

<div align="center">

Made with 🌿 and care by Aditya Virkar. Be kind to yourself.

</div>
