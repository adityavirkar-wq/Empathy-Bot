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
- Always reply in the exact language and script/style the user writes in or selects — English, Hindi (Devanagari), Hinglish, or any other language.
- Avoid toxic positivity.
- In crisis (suicide, self-harm, abuse, danger), stop exercises, express warm concern, mention Tele-MANAS 14416 / 1-800-891-4416 (India) and local crisis/emergency support.`;

  const CRISIS_PATTERNS = [
    /\b(kill\s+mysel?f|kill\s+myslef|end\s+my\s+lif[e]?|want\s+(to|2)\s+die|wanna\s+die|suicid(e|al)|sucid(e|al)|suisid(e|al)|suicde|suicied|take\s+my\s+(own\s+)?life|do\s+(the\s+)?(suicide|sucide|suiside))\b/i,
    /\b(self[\s-]?harm|hurt\s+mysel?f|harm\s+mysel?f|cut\s+mysel?f|cutting\s+mysel?f|burn\s+mysel?f)\b/i,
    /\b(how\s+to\s+(die|kill|hang|overdose|hurt\s+myself)|methods?\s+of\s+(suicide|sucide|self[\s-]?harm))\b/i,
    /\b(being\s+abused|someone\s+is\s+(hurting|hitting|abusing)\s+me|not\s+safe\s+at\s+home|in\s+danger\s+right\s+now)\b/i,
    /\b(no\s+reason\s+to\s+live|better\s+off\s+dead|can'?t\s+go\s+on\s+living)\b/i,
    /\b(mujhe\s+jeene\s+ka\s+man+n?\s+nah?i(\s+hai)?|jeene\s+ka\s+man+n?\s+nah?i|jeena\s+nah?i\s+cha?ht[aei]|zindagi\s+khatam)\b/i,
    /\b(kh?ud\s+ko\s+(khatam|nuksan|chot|maar)|apne\s+aap\s+ko\s+(khatam|maar)|(suicide|sucide|suiside)\s+karna(\s+hai)?|aatmahatya)\b/i,
    /\b(mar\s+ja+na\s+cha?ht[aei]|marna\s+cha?ht[aei]|main\s+mar\s+jaunga|main\s+mar\s+jaungi)\b/i,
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

  const DEVANAGARI_RE = /[\u0900-\u097F]/;
  const HINGLISH_RE = /\b(mujhe|mera|meri|mere|main|hoon|hun|hai|hain|nahi|nhi|kya|kaise|kaisa|kaisi|bahut|bhot|thak|udaas|udas|pareshan|ghabrahat|akela|akeli|gussa|dar|mann|man|zindagi|yaar|dost|tumhe|aapko|kisne|banaya|karna|chahta|chahti|raha|rahi|baat)\b/i;

  const EMOTIONS = [
    {
      re: /\b(exhausted|tired|burnout|burned\s+out|drained|worn\s+out|sleepy|thak\s*gay[aei]|thakan|neend)\b|(थक\s*गय|थकान|बेहद\s*थक)/i,
      labels: { en: "Exhausted / Drained", hi: "थका हुआ / भारीपन", hinglish: "Exhausted / Thaka hua" },
      reflections: {
        en: "That sounds exhausting, and I can hear how much you've been carrying.",
        hi: "यह सुनकर लगता है कि आप बहुत थक चुके हैं, और आपने काफी कुछ अकेले संभाला है।",
        hinglish: "Yeh sun kar lagta hai ki aap kaafi thak gaye hain, aur aapne bahut kuch akela sambhala hai.",
      },
    },
    {
      re: /\b(anxious|anxiety|worried|panic|nervous|overwhelmed|stressed|stress|tension|ghabrahat|pareshan|chinta)\b|(चिंता|घबराहट|परेशान|तनाव|डर\s+लग|बेचैन)/i,
      labels: { en: "Anxious / Overwhelmed", hi: "चिंतित / बेचैन", hinglish: "Anxious / Pareshan" },
      reflections: {
        en: "It sounds like your mind is carrying a lot at once right now, and feeling overwhelmed makes so much sense.",
        hi: "ऐसा लग रहा है कि अभी आपके दिमाग में एक साथ बहुत कुछ चल रहा है, और घबराहट महसूस होना स्वाभाविक है।",
        hinglish: "Aisa lag raha hai ki abhi aapke dimaag me ek saath bahut kuch chal raha hai, aur aise me pareshan feel hona bilkul samajh aata hai.",
      },
    },
    {
      re: /\b(sad|lonely|alone|down|heartbroken|grief|crying|empty|hopeless|depressed|miserable|unhappy|not\s+(nice|good|great|okay|ok|fine|well)|feeling\s+(bad|low|awful|terrible|horrible|hurt|down)|udaas|udas|akela|akeli|rona|dukhi|dukh|tanha|bura\s+lag|theek\s+nahi|achha\s+nahi)\b|(उदास|अकेला|अकेली|दुखी|दुःख|रोना|खालीपन|तन्हा|बुरा\s+लग|ठीक\s+नहीं)/i,
      labels: { en: "Sad / Heavy-hearted", hi: "उदास / अकेलापन", hinglish: "Sad / Udaas" },
      reflections: {
        en: "I hear how heavy and rough things feel right now, and I'm really glad you shared that instead of holding it in.",
        hi: "मैं समझ सकता हूँ कि अभी मन कितना भारी महसूस कर रहा होगा, और अच्छा है कि आपने यह बात साझा की।",
        hinglish: "Main samajh sakta hoon ki abhi dil kitna bhaari aur off feel kar raha hoga, aur achha hai ki aapne yeh baat share ki.",
      },
    },
    {
      re: /\b(angry|mad|frustrated|annoyed|furious|irritated|unfair|gussa|chidh|naraz)\b|(गुस्सा|चिढ़|नाराज़|झुंझलाहट)/i,
      labels: { en: "Frustrated / Angry", hi: "गुस्सा / झुंझलाहट", hinglish: "Frustrated / Gussa" },
      reflections: {
        en: "I can hear how frustrating that situation has been, and it makes sense that you're feeling worn thin by it.",
        hi: "मैं सुन पा रहा हूँ कि यह स्थिति कितनी झुंझलाहट भरी रही है, और आपका गुस्सा होना समझ में आता है।",
        hinglish: "Main sun paa raha hoon ki yeh situation kitni frustrating rahi hai, aur aise me gussa aana bilkul valid hai.",
      },
    },
    {
      re: /\b(stuck|lost|confused|unsure|unmotivated|procrastinating|behind|uljhan)\b|(समझ\s+नहीं|उलझन|अटका\s+हुआ)/i,
      labels: { en: "Stuck / Uncertain", hi: "उलझन / अटका हुआ", hinglish: "Stuck / Uljhan" },
      reflections: {
        en: "Feeling stuck like that can feel quietly frustrating, especially when you care about moving forward.",
        hi: "जब रास्ता साफ़ न दिखे तो ऐसे अटके हुए महसूस करना सच में थकाने वाला होता है।",
        hinglish: "Jab rasta clear nahi lagta toh aise stuck feel karna kaafi heavy lag sakta hai.",
      },
    },
    {
      re: /\b(happy|proud|relieved|calm|better|good|grateful|win|accomplished|khush|shant|behtar|sukoon)\b|(खुश|शांत|बेहतर|सुकून|अच्छा\s+लग)/i,
      labels: { en: "Calm / Encouraged", hi: "शांत / आशावान", hinglish: "Calm / Khush" },
      reflections: {
        en: "I'm really glad to hear that—it sounds like a meaningful moment, and you deserve to let yourself feel proud of it.",
        hi: "यह सुनकर बहुत अच्छा लगा—यह एक खास पल लगता है, और आप इस सुकून के हकदार हैं।",
        hinglish: "Yeh sun kar bahut achha laga—yeh ek meaningful moment hai, aur aapko is sukoon par proud feel karna chahiye.",
      },
    },
  ];

  function detectLanguage(message, languageOverride) {
    const ov = (languageOverride || "").trim().toLowerCase();
    if (ov && ov !== "auto") {
      if (ov === "en" || ov === "english") return "en";
      if (ov === "hi" || ov === "hindi") return "hi";
      if (ov === "hinglish") return "hinglish";
      return ov;
    }
    if (DEVANAGARI_RE.test(message || "")) return "hi";
    if (HINGLISH_RE.test(message || "")) return "hinglish";
    return "en";
  }

  function detectEmotion(message, lang) {
    const labelLang = lang === "hi" || lang === "hinglish" ? lang : "en";
    for (const rule of EMOTIONS) {
      if (rule.re.test(message || "")) {
        return { label: rule.labels[labelLang], reflection: rule.reflections[labelLang] };
      }
    }
    return { label: null, reflection: null };
  }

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

  async function callDirectLlm(message, history, provider, apiKey, mood, language) {
    if (!apiKey) return null;
    const hints = [];
    if (mood) hints.push(`User mood check-in: ${mood}`);
    if (language && language !== "auto") hints.push(`Reply strictly in this language/style: ${language}`);
    const promptMsg = hints.length ? `[${hints.join("; ")}]\n${message}` : message;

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

  function choicePrompt(lang) {
    if (lang === "hi") return "क्या आप इस बारे में बात करना चाहेंगे, कोई शांत करने वाला अभ्यास आज़माएं, या एक छोटा अगला कदम सोचें?";
    if (lang === "hinglish") return "Kya aap is baare me baat karna chahenge, koi chhota calming exercise try karein, ya ek chhota next step sochein?";
    return "Would you like to talk it through, try a short calming exercise, or think about a small next step?";
  }

  function localFallbackReply(text, lang, emotion, rawLanguage, historyCount = 0) {
    if (/(किसने\s+बनाया|तुम्हें\s+किसने)/.test(text)) {
      return "मैं Empathy Bot हूँ, और मुझे Aditya Virkar ने बनाया है। मैं एक AI साथी हूँ जो आपकी बात सुनने, माइंडफुलनेस अभ्यास कराने और हल्के प्रोत्साहन के लिए यहाँ हूँ। अभी आप कैसा महसूस कर रहे हैं?";
    }
    if (/\b((tumhe|tujhe|aapko|tmhe|ise)\s+kisne\s+banaya|kisne\s+banaya(\s+hai)?(\s+tumhe|\s+aapko)?|banane\s+wala\s+kaun)\b/i.test(text)) {
      return "Main Empathy Bot hoon, aur mujhe Aditya Virkar ne banaya hai. Main ek AI companion hoon jo emotional support, mindfulness exercises, aur gentle motivation ke liye yahan hoon. Aaj aap kaisa feel kar rahe hain?";
    }
    if (/\b(who\s+(made|created|built|developed|wrote|designed)\s+you|who\s+is\s+your\s+(creator|maker|author|developer)|your\s+creator)\b/i.test(text)) {
      return "I am Empathy Bot, created by Aditya Virkar. I'm an AI companion here to listen warmly, guide mindfulness exercises, and support you gently. How are you feeling right now?";
    }
    if (/\b(are\s+you\s+(a\s+)?(therapist|doctor|counselor|human|real|ai)|replace\s+therapy)\b/i.test(text)) {
      if (lang === "hi") return "मैं Empathy Bot हूँ—एक AI साथी, डॉक्टर या थेरेपिस्ट नहीं। मैं आपकी बात ध्यान से सुन सकता हूँ और शांत होने में मदद कर सकता हूँ। अभी आप कैसा महसूस कर रहे हैं?";
      if (lang === "hinglish") return "Main Empathy Bot hoon—ek AI companion, doctor ya therapist nahi. Main aapki baat sunne aur aapko calm feel karane ke liye hoon. Abhi aap kaisa feel kar rahe hain?";
      return "I'm Empathy Bot—an AI companion here to listen, offer calm breathing or grounding exercises, and support you gently. I'm not a therapist or a doctor, and I can't diagnose, treat, or replace professional care. How are you feeling right now?";
    }
    if (/\b(journal|reflect|reflection\s+prompt|prompt)\b/i.test(text)) {
      if (lang === "hi") return "यहाँ एक शांत चिंतन प्रश्न है: यदि आपका कोई करीबी दोस्त अभी ऐसा ही महसूस कर रहा होता, तो आप उससे क्या कहते?";
      if (lang === "hinglish") return "Yahan ek gentle reflection sawaal hai: Agar aapka koi close dost bilkul waisa hi feel kar raha hota, toh aap unse kya kehte?";
      return "Here's a gentle reflection question you can take at your own pace: If a close friend were feeling exactly what you're feeling right now, what would you say to them?";
    }
    if (/\b(next\s+step|motivat|small\s+step|what\s+should\s+i\s+do)\b/i.test(text)) {
      if (lang === "hi") return "आज सब कुछ एक साथ सुलझाने की ज़रूरत नहीं है। अभी 5 मिनट का कौन-सा छोटा कदम संभव लगता है?";
      if (lang === "hinglish") return "Aaj sab kuch ek saath solve karne ki zaroorat nahi hai. Abhi 5 minute ka kaunsa ek chhota step doable lagta hai?";
      return "Let's shrink things down so it feels light—you don't have to solve everything today. What is one tiny, 5-minute step that would feel doable right now?";
    }
    if (/\b(exercise|calm\s+down|mindfulness|box\s*breath|grounding)\b/i.test(text)) {
      if (lang === "hi") return "हम इसे सरल रख सकते हैं—आप बाईं ओर से Box Breathing (4-4-4-4) या 5-4-3-2-1 Grounding शुरू कर सकते हैं, या मुझे बता सकते हैं कि अभी आपका शरीर कैसा महसूस कर रहा है।";
      if (lang === "hinglish") return "Hum ise bilkul simple rakh sakte hain—aap Box Breathing (4-4-4-4) ya 5-4-3-2-1 Grounding card yahan chala sakte hain, ya mujhe bata sakte hain ki aap abhi kaisa feel kar rahe hain.";
      return "We can keep it really simple and gentle. You can use the Box Breathing (4-4-4-4) or 5-4-3-2-1 Grounding card right here in the chat, or tell me how your body feels right now.";
    }
    if (/\b(vent|talk\s+it\s+through|just\s+listen)\b/i.test(text)) {
      if (lang === "hi") return "मैं पूरे ध्यान से सुन रहा हूँ—बिना किसी जल्दबाज़ी के आप मन की बात कह सकते हैं। सबसे ज़्यादा क्या भारी लग रहा है?";
      if (lang === "hinglish") return "Main dhyan se sun raha hoon—bina kisi pressure ke aap dil ki baat keh sakte hain. Sabse zyada kya baat dil par bhaari lag rahi hai?";
      return "I'm listening, and you can let it out without worrying about fixing anything yet. What's been weighing on you the most?";
    }
    if (lang !== "en" && lang !== "hi" && lang !== "hinglish") {
      return `I hear you, and your feelings matter. For fluent replies in ${rawLanguage}, add a free Gemini or Groq key under API Setup—otherwise I'm still right here with you. ${choicePrompt("en")}`;
    }
    if (emotion.reflection) {
      return `${emotion.reflection} ${choicePrompt(lang)}`;
    }
    if (lang === "hi") {
      const hiVariants = [
        `यह साझा करने के लिए धन्यवाद—मैं समझता हूँ कि यह बात आपके मन में है। ${choicePrompt("hi")}`,
        "मैं आपकी बात ध्यान से सुन रहा हूँ। अभी सबसे भारी क्या लग रहा है? आप अपने शब्दों में बता सकते हैं।",
        "आपकी भावनाएँ मायने रखती हैं, और यहाँ किसी बात की जल्दबाज़ी नहीं है। क्या आप थोड़ा और बताना चाहेंगे?",
      ];
      return hiVariants[historyCount % hiVariants.length];
    }
    if (lang === "hinglish") {
      const hinglishVariants = [
        `Yeh share karne ke liye shukriya—main sun raha hoon ki yeh baat aapke mann me chal rahi hai. ${choicePrompt("hinglish")}`,
        "Main dhyan se sun raha hoon. Abhi jo sabse zyada bhaari lag raha hai, aap bina hesitation ke bata sakte hain—kya hua aaj?",
        "Aapki feelings bilkul valid hain, aur yahan koi jaldi nahi hai. Kya aap thoda aur share karna chahenge ya ek calming break lein?",
      ];
      return hinglishVariants[historyCount % hinglishVariants.length];
    }
    const enVariants = [
      `Thank you for sharing that with me—I hear that this has been sitting on your mind. ${choicePrompt("en")}`,
      "I'm really glad you reached out. You don't have to carry all of that silently—what part of it feels heaviest right now?",
      "I'm right here listening, with zero judgment or rush. Would it help to unpack what happened, or take a slow breathing pause together?",
      "That makes sense to feel worn down by. Take a breath—do you want to keep talking it through, or try one tiny step to lighten today?",
    ];
    return enVariants[historyCount % enVariants.length];
  }

  async function processTurn({ message, history, activeExercise, exerciseStep, provider, apiKey, mood, language }) {
    const lang = detectLanguage(message, language);
    const emotion = detectEmotion(message, lang);
    const safety = evaluateSafety(message);

    if (safety.triggered) {
      return {
        reply: safety.response,
        safety_category: safety.category,
        stop_exercises: safety.stop_exercises,
        active_exercise: safety.stop_exercises ? null : activeExercise,
        exercise_step: safety.stop_exercises ? 0 : exerciseStep,
        provider_used: "safety-guardrail",
        detected_emotion: emotion.label,
        reply_language: lang,
      };
    }

    if (provider !== "fallback" && apiKey) {
      try {
        const llm = await callDirectLlm(message, history || [], provider, apiKey, mood, language);
        if (llm) {
          return {
            reply: llm.reply,
            safety_category: "none",
            stop_exercises: false,
            active_exercise: activeExercise,
            exercise_step: exerciseStep,
            provider_used: llm.provider_used,
            detected_emotion: emotion.label,
            reply_language: lang,
          };
        }
      } catch {
        // Fall through to local compassion engine
      }
    }

    return {
      reply: localFallbackReply(message, lang, emotion, language, (history || []).length),
      safety_category: "none",
      stop_exercises: false,
      active_exercise: activeExercise,
      exercise_step: exerciseStep,
      provider_used: "Static Mode (Local Compassion Engine)",
      detected_emotion: emotion.label,
      reply_language: lang,
    };
  }

  function closeConversation(language) {
    const lang = detectLanguage("", language);
    if (lang === "hi") {
      return { reply: "विदा लेने से पहले बस इतना कहना चाहता हूँ कि आज खुद के लिए थोड़ा समय निकालना बहुत हिम्मत की बात है। जब भी मन करे आप यहाँ वापस आ सकते हैं।" };
    }
    if (lang === "hinglish") {
      return { reply: "Jaane se pehle bas itna kehna chahta hoon ki aaj khud ke liye waqt nikalna aur apni feelings share karna sach me himmat ki baat hai. Aap kabhi bhi wapas aa sakte hain." };
    }
    return {
      reply:
        "Before you head off, I want to acknowledge that taking time to check in with yourself and put your feelings into words took real care and courage today. Be gentle with yourself for the rest of the day, and remember you can come back anytime you want a quiet space to talk.",
    };
  }

  return { getDailyQuote, evaluateSafety, processTurn, closeConversation };
})();
