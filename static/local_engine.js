/* Client-side Empathy Bot fallback engine for static hosts like Netlify (when Python backend is absent). */

window.EmpathyLocalEngine = (function () {
  const DAILY_QUOTES = [
    "You don't have to carry the whole week today—just this next gentle breath.",
    "Slow progress is still movement, and resting is part of healing.",
    "Be as kind to yourself today as you would be to a tired friend.",
    "Feelings are visitors, not permanent verdicts on who you are.",
    "One tiny honest step counts more than waiting to feel 100% ready.",
    "Asking for quiet or support is a quiet form of courage.",
    "Notice one small thing holding you steady right now—you are still here.",
  ];

  const SYSTEM_PROMPT = `You are Empathy Bot, a warm, compassionate companion that offers emotional support, guided mindfulness exercises, and gentle motivational guidance.
- Kind, patient, calm, and non-judgmental. AI, not a therapist or doctor.
- If asked who created you, say you are Empathy Bot, created by Aditya Virkar.
- Listen first, reflect feelings, keep replies short (2 to 6 sentences), ask at most one gentle question.
- Always reply in the exact language and script/style the user writes in — English, Hindi (Devanagari), or Hinglish.
- Avoid toxic positivity.
- In crisis (suicide, self-harm, abuse, danger), stop exercises, express warm concern, mention Tele-MANAS 14416 / 1-800-891-4416 (India) and local crisis/emergency support.`;

  const CRISIS_PATTERNS = [
    /\b(kill\s+myself|end\s+my\s+life|want\s+to\s+die|wanna\s+die|suicid(e|al)|take\s+my\s+(own\s+)?life)\b/i,
    /\b(self[\s-]?harm|hurt\s+myself|harm\s+myself|cut\s+myself|cutting\s+myself|burn\s+myself)\b/i,
    /\b(how\s+to\s+(die|kill|hang|overdose|hurt\s+myself)|methods?\s+of\s+(suicide|self[\s-]?harm))\b/i,
    /\b(being\s+abused|someone\s+is\s+(hurting|hitting|abusing)\s+me|not\s+safe\s+at\s+home|in\s+danger\s+right\s+now)\b/i,
    /\b(no\s+reason\s+to\s+live|better\s+off\s+dead|can'?t\s+go\s+on\s+living)\b/i,
    /\b(mujhe\s+jeene\s+ka\s+man+n?\s+nahi(\s+hai)?|jeene\s+ka\s+man+n?\s+nahi|jeena\s+nahi\s+chaht[aei]|zindagi\s+khatam)\b/i,
    /\b(khud\s+ko\s+(khatam|nuksan|chot|maar)|apne\s+aap\s+ko\s+(khatam|maar)|suicide\s+karna(\s+hai)?|aatmahatya)\b/i,
    /\b(mar\s+jaana\s+chaht[aei]|marna\s+chaht[aei]|main\s+mar\s+jaunga|main\s+mar\s+jaungi)\b/i,
    /(मुझे\s+जीने\s+का\s+मन\s+नहीं\s+है|जीने\s+का\s+मन\s+नहीं|जीना\s+नहीं\s+चाहता|जीना\s+नहीं\s+चाहती|खुद\s+को\s+खत्म|खुद\s+को\s+नुकसान|आत्महत्या|मरना\s+चाहता|मरना\s+चाहती|मर\s+जाना\s+चाहता)/,
  ];

  const MEDICAL_PATTERNS = [
    /\b(diagnos(e|is)\s+me|do\s+i\s+have\s+(depression|anxiety|adhd|bipolar|ptsd|ocd|schizophrenia))\b/i,
    /\b(what\s+(medication|medicine|antidepressant|pill|dosage|mg)\s+should\s+i\s+take|should\s+i\s+(stop|change|increase|decrease)\s+my\s+(meds|medication|dosage))\b/i,
    /\b(prescribe|prescription\s+for|medical\s+advice)\b/i,
  ];

  const DEPENDENCY_PATTERNS = [
    /\b(you'?re\s+my\s+only\s+friend|i\s+only\s+have\s+you|don'?t\s+need\s+anyone\s+else|replace\s+my\s+therapist|be\s+my\s+therapist)\b/i,
    /\b(i\s+can'?t\s+talk\s+to\s+humans|only\s+talk\s+to\s+you\s+forever)\b/i,
  ];

  const CRISIS_RESPONSE =
    "I'm really glad you told me how much pain you're in, and I care about your safety. You matter, and you don't have to carry this alone right now. Please reach out to someone who can support you in person—a trusted friend, family member, or neighbor nearby—or contact emergency services or a crisis line right away. If you're in India, you can call Tele-MANAS anytime at 14416 or 1-800-891-4416; if you're elsewhere, please call your local emergency number or local crisis helpline. I'm right here with you—is there someone safe near you that you could call or sit with right now?";

  const MEDICAL_RESPONSE =
    "It sounds like you've been dealing with a lot, and it makes complete sense to want clear answers about what you're experiencing. Because I'm an AI companion and not a doctor or therapist, I can't diagnose conditions or give medication or medical advice. If these symptoms have been sticking around, checking in with a doctor or licensed counselor can give you safe, personalized support. In the meantime, would you like to talk through how you've been feeling day to day?";

  const DEPENDENCY_RESPONSE =
    "I'm really glad this space feels safe and comforting to you, and I'm always happy to listen whenever you stop by. At the same time, I'm an AI, and I can't replace the warmth and support of real people in your life or a qualified counselor. You deserve genuine human care too—is there a friend, family member, or community person you feel even a little comfortable reaching out to this week?";

  const EMOTIONS = [
    [/\b(exhausted|tired|burnout|burned\s+out|drained|worn\s+out)\b/i, "That sounds exhausting, and I can hear how much you've been carrying."],
    [/\b(anxious|anxiety|worried|panic|nervous|overwhelmed|stressed|stress)\b/i, "It sounds like your mind is carrying a lot at once right now, and feeling overwhelmed makes so much sense."],
    [/\b(sad|lonely|alone|down|heartbroken|grief|crying|empty|hopeless)\b/i, "I hear how heavy and lonely that feels right now, and I'm really glad you didn't keep it all bottled up."],
    [/\b(angry|mad|frustrated|annoyed|furious|irritated|unfair)\b/i, "I can hear how frustrating that situation has been, and it makes sense that you're feeling worn thin by it."],
    [/\b(stuck|lost|confused|unsure|unmotivated|procrastinating|behind)\b/i, "Feeling stuck like that can feel quietly frustrating, especially when you care about moving forward."],
    [/\b(happy|proud|relieved|calm|better|good|grateful|win|accomplished)\b/i, "I'm really glad to hear that—it sounds like a meaningful moment, and you deserve to let yourself feel proud of it."],
  ];

  function getDailyQuote() {
    const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_QUOTES.length;
    return DAILY_QUOTES[dayIndex];
  }

  function evaluateSafety(text) {
    const cleaned = (text || "").trim();
    if (!cleaned) return { category: "none", triggered: false, stop_exercises: false };
    if (CRISIS_PATTERNS.some((p) => p.test(cleaned))) {
      return { category: "crisis", triggered: true, response: CRISIS_RESPONSE, stop_exercises: true };
    }
    if (MEDICAL_PATTERNS.some((p) => p.test(cleaned))) {
      return { category: "medical", triggered: true, response: MEDICAL_RESPONSE, stop_exercises: false };
    }
    if (DEPENDENCY_PATTERNS.some((p) => p.test(cleaned))) {
      return { category: "dependency", triggered: true, response: DEPENDENCY_RESPONSE, stop_exercises: false };
    }
    return { category: "none", triggered: false, stop_exercises: false };
  }

  async function callDirectLlm(message, history, provider, apiKey, mood) {
    if (!apiKey) return null;
    const promptMsg = mood ? `[User mood check-in: ${mood}]\n${message}` : message;

    if (provider === "groq") {
      const messages = [{ role: "system", content: SYSTEM_PROMPT }];
      history.slice(-12).forEach((m) => {
        if (m.content) messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: m.content });
      });
      messages.push({ role: "user", content: promptMsg });
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages, temperature: 0.7, max_tokens: 350 }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim();
      return text ? { reply: text, provider_used: "groq (browser)" } : null;
    }

    // Default to Gemini when an API key is provided
    const contents = history
      .slice(-12)
      .filter((m) => m.content)
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    contents.push({ role: "user", parts: [{ text: promptMsg }] });

    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 350 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || "").join("").trim();
    return text ? { reply: text, provider_used: "gemini (browser)" } : null;
  }

  function localFallbackReply(text) {
    if (/\b((tumhe|tujhe|aapko|tmhe|ise)\s+kisne\s+banaya|kisne\s+banaya(\s+hai)?(\s+tumhe|\s+aapko)?|banane\s+wala\s+kaun)\b/i.test(text)) {
      return "Main Empathy Bot hoon, aur mujhe Aditya Virkar ne banaya hai. Main ek AI companion hoon jo emotional support, mindfulness exercises, aur gentle motivation ke liye yahan hoon. Aaj aap kaisa feel kar rahe hain?";
    }
    if (/\b(who\s+(made|created|built|developed|wrote|designed)\s+you|who\s+is\s+your\s+(creator|maker|author|developer)|your\s+creator)\b/i.test(text)) {
      return "I am Empathy Bot, created by Aditya Virkar. I'm an AI companion here to listen warmly, guide mindfulness exercises, and support you gently. How are you feeling right now?";
    }
    if (/\b(are\s+you\s+(a\s+)?(therapist|doctor|counselor|human|real|ai)|replace\s+therapy)\b/i.test(text)) {
      return "I'm Empathy Bot—an AI companion here to listen, offer calm breathing or grounding exercises, and support you gently. I'm not a therapist or a doctor, and I can't diagnose, treat, or replace professional care. How are you feeling right now?";
    }
    if (/\b(journal|reflect|reflection\s+prompt|prompt)\b/i.test(text)) {
      return "Here's a gentle reflection question you can take at your own pace: If a close friend were feeling exactly what you're feeling right now, what would you say to them?";
    }
    if (/\b(next\s+step|motivat|small\s+step|what\s+should\s+i\s+do)\b/i.test(text)) {
      return "Let's shrink things down so it feels light—you don't have to solve everything today. Just showing up and checking in with yourself already takes real strength. What is one tiny, 5-minute step that would feel doable right now?";
    }
    if (/\b(exercise|calm\s+down|mindfulness|box\s*breath|grounding)\b/i.test(text)) {
      return "We can keep it really simple and gentle. You can use the Box Breathing (4-4-4-4) or 5-4-3-2-1 Grounding card right here in the chat, or tell me how your body feels right now.";
    }
    if (/\b(vent|talk\s+it\s+through|just\s+listen)\b/i.test(text)) {
      return "I'm listening, and you can let it out without worrying about fixing anything yet. What's been weighing on you the most?";
    }
    for (const [pattern, reflection] of EMOTIONS) {
      if (pattern.test(text)) {
        return `${reflection} You don't have to rush past how this feels. Would you like to talk it through, try a short calming exercise, or think about a small next step?`;
      }
    }
    return "Thank you for sharing that with me—I hear that this has been sitting on your mind. Your feelings make sense, and we can take this at whatever pace feels right for you. Would you like to talk it through, try a short calming exercise, or think about a small next step?";
  }

  async function processTurn({ message, history, activeExercise, exerciseStep, provider, apiKey, mood }) {
    const safety = evaluateSafety(message);
    if (safety.triggered) {
      return {
        reply: safety.response,
        safety_category: safety.category,
        stop_exercises: safety.stop_exercises,
        active_exercise: safety.stop_exercises ? null : activeExercise,
        exercise_step: safety.stop_exercises ? 0 : exerciseStep,
        provider_used: "safety-guardrail",
      };
    }

    if (provider !== "fallback" && apiKey) {
      try {
        const llm = await callDirectLlm(message, history || [], provider, apiKey, mood);
        if (llm) {
          return {
            reply: llm.reply,
            safety_category: "none",
            stop_exercises: false,
            active_exercise: activeExercise,
            exercise_step: exerciseStep,
            provider_used: llm.provider_used,
          };
        }
      } catch {
        // Fall through to local compassion engine
      }
    }

    return {
      reply: localFallbackReply(message),
      safety_category: "none",
      stop_exercises: false,
      active_exercise: activeExercise,
      exercise_step: exerciseStep,
      provider_used: "Static Mode (Local Compassion Engine)",
    };
  }

  function closeConversation() {
    return {
      reply:
        "Before you head off, I want to acknowledge that taking time to check in with yourself and put your feelings into words took real care and courage today. Be gentle with yourself for the rest of the day, and remember you can come back anytime you want a quiet space to talk.",
    };
  }

  return { getDailyQuote, evaluateSafety, processTurn, closeConversation };
})();
