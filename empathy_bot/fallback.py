"""Compassionate multilingual fallback engine with emotion detection (English, Hindi, Hinglish)."""

import re
from typing import Dict, List, Optional, Tuple

from .exercises import EXERCISES
from .prompts import REFLECTION_PROMPTS

_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_HINGLISH_MARKERS = re.compile(
    r"\b(mujhe|mera|meri|mere|main|hoon|hun|hai|hain|nahi|nhi|kya|kaise|kaisa|kaisi|bahut|bhot|"
    r"thak|udaas|udas|pareshan|ghabrahat|akela|akeli|gussa|dar|mann|man|zindagi|yaar|dost|"
    r"tumhe|aapko|kisne|banaya|karna|chahta|chahti|raha|rahi|lag\s+raha|samajh|madad|baat)\b",
    re.I,
)

_EMOTION_RULES: List[Tuple[re.Pattern, str, Dict[str, str], Dict[str, str]]] = [
    (
        re.compile(
            r"(\b(exhausted|tired|burnout|burned\s+out|drained|worn\s+out|sleepy|thak\s*gay[aei]|thakan|neend|kamzor)\b|"
            r"(थक\s*गय|थकान|बेहद\s*थक|नींद\s*नहीं|टूट\s*सा))",
            re.I,
        ),
        "exhausted",
        {"en": "Exhausted / Drained", "hi": "थका हुआ / भारीपन", "hinglish": "Exhausted / Thaka hua"},
        {
            "en": "That sounds exhausting, and I can hear how much you've been carrying.",
            "hi": "यह सुनकर लगता है कि आप बहुत थक चुके हैं, और आपने काफी कुछ अकेले संभाला है।",
            "hinglish": "Yeh sun kar lagta hai ki aap kaafi thak gaye hain, aur aapne bahut kuch akela sambhala hai.",
        },
    ),
    (
        re.compile(
            r"(\b(anxious|anxiety|worried|panic|panicking|nervous|overwhelmed|stressed|stress|tension|ghabrahat|pareshan|chinta|dar\s+lag)\b|"
            r"(चिंता|घबराहट|परेशान|तनाव|डर\s+लग|बेचैन))",
            re.I,
        ),
        "overwhelmed",
        {"en": "Anxious / Overwhelmed", "hi": "चिंतित / बेचैन", "hinglish": "Anxious / Pareshan"},
        {
            "en": "It sounds like your mind is carrying a lot at once right now, and feeling overwhelmed makes so much sense.",
            "hi": "ऐसा लग रहा है कि अभी आपके दिमाग में एक साथ बहुत कुछ चल रहा है, और ऐसे में घबराहट महसूस होना स्वाभाविक है।",
            "hinglish": "Aisa lag raha hai ki abhi aapke dimaag me ek saath bahut kuch chal raha hai, aur aise me pareshan ya anxious feel hona bilkul samajh aata hai.",
        },
    ),
    (
        re.compile(
            r"(\b(sad|lonely|alone|down|heartbroken|grief|crying|empty|hopeless|depressed|miserable|unhappy|"
            r"not\s+(nice|good|great|okay|ok|fine|well)|feeling\s+(bad|low|awful|terrible|horrible|hurt|down)|"
            r"udaas|udas|akela|akeli|rona|dukhi|dukh|tanha|bura\s+lag|theek\s+nahi|achha\s+nahi)\b|"
            r"(उदास|अकेला|अकेली|दुखी|दुःख|रोना|खालीपन|तन्हा|बुरा\s+लग|ठीक\s+नहीं))",
            re.I,
        ),
        "sad",
        {"en": "Sad / Heavy-hearted", "hi": "उदास / अकेलापन", "hinglish": "Sad / Udaas"},
        {
            "en": "I hear how heavy and rough things feel right now, and I'm really glad you shared that instead of holding it in.",
            "hi": "मैं समझ सकता हूँ कि अभी मन कितना भारी महसूस कर रहा होगा, और अच्छा है कि आपने इसे अपने अंदर दबाकर नहीं रखा।",
            "hinglish": "Main samajh sakta hoon ki abhi dil kitna bhaari aur off feel kar raha hoga, aur achha hai ki aapne yeh baat share ki.",
        },
    ),
    (
        re.compile(
            r"(\b(angry|mad|frustrated|annoyed|furious|irritated|unfair|gussa|chidh|naraz)\b|"
            r"(गुस्सा|चिढ़|नाराज़|झुंझलाहट))",
            re.I,
        ),
        "frustrated",
        {"en": "Frustrated / Angry", "hi": "गुस्सा / झुंझलाहट", "hinglish": "Frustrated / Gussa"},
        {
            "en": "I can hear how frustrating that situation has been, and it makes sense that you're feeling worn thin by it.",
            "hi": "मैं सुन पा रहा हूँ कि यह स्थिति कितनी झुंझलाहट भरी रही है, और आपका गुस्सा या निराश होना समझ में आता है।",
            "hinglish": "Main sun paa raha hoon ki yeh situation kitni frustrating rahi hai, aur aise me gussa ya chidh aana bilkul valid hai.",
        },
    ),
    (
        re.compile(
            r"(\b(stuck|lost|confused|unsure|unmotivated|procrastinating|behind|samajh\s+nahi|uljhan|bhatak)\b|"
            r"(समझ\s+नहीं|उलझन|अटका\s+हुआ|खोया\s+सा))",
            re.I,
        ),
        "stuck",
        {"en": "Stuck / Uncertain", "hi": "उलझन / अटका हुआ", "hinglish": "Stuck / Uljhan"},
        {
            "en": "Feeling stuck like that can feel quietly frustrating, especially when you care about moving forward.",
            "hi": "जब हम आगे बढ़ना चाहते हैं और रास्ता साफ़ नहीं दिखता, तो ऐसे अटके हुए महसूस करना सच में थकाने वाला होता है।",
            "hinglish": "Jab hum aage badhna chahte hain aur rasta clear nahi lagta, toh aise stuck feel karna kaafi heavy lag sakta hai.",
        },
    ),
    (
        re.compile(
            r"(\b(happy|proud|relieved|calm|better|good|grateful|win|accomplished|khush|shant|behtar|sukoon|achha)\b|"
            r"(खुश|शांत|बेहतर|सुकून|अच्छा\s+लग|गर्व))",
            re.I,
        ),
        "encouraged",
        {"en": "Calm / Encouraged", "hi": "शांत / आशावान", "hinglish": "Calm / Khush"},
        {
            "en": "I'm really glad to hear that—it sounds like a meaningful moment, and you deserve to let yourself feel proud of it.",
            "hi": "यह सुनकर बहुत अच्छा लगा—यह एक खास पल लगता है, और आप इस सुकून के पूरे हकदार हैं।",
            "hinglish": "Yeh sun kar bahut achha laga—yeh ek meaningful moment hai, aur aapko is sukoon par proud feel karna chahiye.",
        },
    ),
]

_AI_IDENTITY_PATTERN = re.compile(
    r"\b(are\s+you\s+(a\s+)?(therapist|doctor|counselor|human|real|ai)|can\s+you\s+treat|replace\s+therapy|"
    r"kya\s+tum\s+(doctor|therapist|ai|insaan)|tum\s+kaun\s+ho)\b",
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

_CREATOR_HI_PATTERN = re.compile(r"(किसने\s+बनाया|किसने\s+तैयार\s+किया|तुम्हें\s+किसने)")

_EXERCISE_REQUEST_PATTERNS: List[Tuple[re.Pattern, str]] = [
    (re.compile(r"\b(box\s*breath|breathing|breathe|saans)\b|(साँस|श्वास)", re.I), "box_breathing"),
    (re.compile(r"\b(5[\s-]?4[\s-]?3[\s-]?2[\s-]?1|ground(ing)?)\b", re.I), "grounding_54321"),
    (re.compile(r"\b(body\s*scan)\b", re.I), "body_scan"),
    (re.compile(r"\b(gratitude|thankful|shukriya)\b|(आभार)", re.I), "gratitude_reflection"),
    (re.compile(r"\b(visuali[sz]ation|calm\s+place|safe\s+place)\b", re.I), "calming_visualization"),
]

_CHOICE_VENT = re.compile(r"\b(vent|talk\s+it\s+through|just\s+listen|talk\s+about\s+it|baat\s+kar|sun\s+lo)\b|(बात\s+कर|सुन\s+लो)", re.I)
_CHOICE_EXERCISE = re.compile(r"\b(exercise|calm\s+down|mindfulness|meditat|shant\s+kar|abyas)\b|(अभ्यास|शांत\s+हो)", re.I)
_CHOICE_STEP = re.compile(r"\b(next\s+step|advice|motivat|help\s+me\s+plan|what\s+should\s+i\s+do|small\s+step|agla\s+kadam|chhota\s+step)\b|(अगला\s+कदम|छोटा\s+कदम)", re.I)
_REFLECTION_REQ = re.compile(r"\b(journal|reflect|reflection\s+prompt|prompt|sochne\s+ka\s+sawal)\b|(चिंतन|सवाल)", re.I)


def detect_language(message: str, language_override: Optional[str] = None) -> str:
    """Resolve reply language ('en', 'hi', 'hinglish', or a custom language string)."""
    override = (language_override or "").strip().lower()
    if override and override != "auto":
        if override in ("english", "en"):
            return "en"
        if override in ("hindi", "hi", "हिन्दी", "हिंदी"):
            return "hi"
        if override in ("hinglish",):
            return "hinglish"
        return override

    text = message or ""
    if _DEVANAGARI_RE.search(text):
        return "hi"
    if _HINGLISH_MARKERS.search(text):
        return "hinglish"
    return "en"


def detect_emotion(message: str, lang: str = "en") -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """Return (emotion_key, emotion_label, reflection_sentence) if matched."""
    label_lang = lang if lang in ("en", "hi", "hinglish") else "en"
    for pattern, key, labels, reflections in _EMOTION_RULES:
        if pattern.search(message):
            return key, labels[label_lang], reflections[label_lang]
    return None, None, None


def _choice_prompt(lang: str) -> str:
    if lang == "hi":
        return "क्या आप इस बारे में खुलकर बात करना चाहेंगे, कोई छोटा शांत करने वाला अभ्यास आज़माना चाहेंगे, या आज के लिए एक छोटा अगला कदम सोचें?"
    if lang == "hinglish":
        return "Kya aap is baare me khul kar baat karna chahenge, koi chhota calming exercise try karein, ya aaj ke liye ek chhota next step sochein?"
    return "Would you like to talk it through, try a short calming exercise, or think about a small next step?"


def generate_fallback_reply(
    message: str,
    history: Optional[List[Dict[str, str]]] = None,
    active_exercise: Optional[str] = None,
    exercise_step: int = 0,
    language_override: Optional[str] = None,
) -> Tuple[str, Optional[str], int, Optional[str], str]:
    """Generate a warm multilingual fallback reply plus exercise & emotion metadata."""
    text = (message or "").strip()
    history = history or []
    lang = detect_language(text, language_override)
    _, emotion_label, reflection = detect_emotion(text, lang)

    if _CREATOR_HI_PATTERN.search(text):
        return (
            "मैं Empathy Bot हूँ, और मुझे Aditya Virkar ने बनाया है। "
            "मैं एक AI साथी हूँ जो आपकी बात सुनने, माइंडफुलनेस अभ्यास कराने और हल्के प्रोत्साहन के लिए यहाँ हूँ। "
            "अभी आप कैसा महसूस कर रहे हैं?",
            None,
            0,
            emotion_label,
            "hi",
        )

    if _CREATOR_HINGLISH_PATTERN.search(text):
        return (
            "Main Empathy Bot hoon, aur mujhe Aditya Virkar ne banaya hai. "
            "Main ek AI companion hoon jo emotional support, mindfulness exercises, aur gentle motivation ke liye yahan hoon. "
            "Aaj aap kaisa feel kar rahe hain?",
            None,
            0,
            emotion_label,
            "hinglish",
        )

    if _CREATOR_EN_PATTERN.search(text):
        return (
            "I am Empathy Bot, created by Aditya Virkar. "
            "I'm an AI companion here to listen warmly, guide mindfulness exercises, and support you gently. "
            "How are you feeling right now?",
            None,
            0,
            emotion_label,
            "en",
        )

    if _AI_IDENTITY_PATTERN.search(text):
        if lang == "hi":
            reply = (
                "मैं Empathy Bot हूँ—एक AI साथी जो आपकी बात ध्यान से सुनने, शांत करने वाले अभ्यास कराने और हल्का सहारा देने के लिए है। "
                "मैं डॉक्टर या थेरेपिस्ट नहीं हूँ, इसलिए कोई मेडिकल सलाह या निदान नहीं दे सकता। "
                "अभी आप कैसा महसूस कर रहे हैं?"
            )
        elif lang == "hinglish":
            reply = (
                "Main Empathy Bot hoon—ek AI companion jo aapki baat sunne, breathing ya grounding exercises karane, aur gently support karne ke liye hai. "
                "Main therapist ya doctor nahi hoon, isliye diagnose ya treat nahi kar sakta, par main hamesha sunne ke liye yahan hoon. "
                "Abhi aap kaisa feel kar rahe hain?"
            )
        else:
            reply = (
                "I'm Empathy Bot—an AI companion here to listen, offer calm breathing or grounding exercises, and support you gently. "
                "I'm not a therapist or a doctor, and I can't diagnose, treat, or replace professional care, though I'm always here as a supportive space. "
                "How are you feeling right now, and what kind of support would feel most helpful?"
            )
        return reply, None, 0, emotion_label, lang

    for pattern, ex_key in _EXERCISE_REQUEST_PATTERNS:
        if pattern.search(text):
            ex = EXERCISES[ex_key]
            return f"I'd love to guide you through {ex.title} one gentle step at a time. {ex.steps[0]}", ex_key, 1, emotion_label, lang

    if active_exercise and active_exercise in EXERCISES:
        ex = EXERCISES[active_exercise]
        if re.search(r"\b(stop|pause|enough|exit|cancel|different|ruko|band)\b|(रुक|बंद)", text, re.I):
            return (
                "Of course, we can pause that anytime. There's zero rush—would you rather just talk things through, or rest for a moment?",
                None,
                0,
                emotion_label,
                lang,
            )
        if exercise_step < len(ex.steps):
            prefix = f"{reflection} " if reflection else "Thank you for staying with this. "
            return f"{prefix}{ex.steps[exercise_step]}", active_exercise, exercise_step + 1, emotion_label, lang
        return f"You made it all the way through {ex.title}. {ex.closing}", None, 0, emotion_label, lang

    if _REFLECTION_REQ.search(text):
        idx = len(history) % len(REFLECTION_PROMPTS)
        if lang == "hi":
            return "यहाँ एक शांत चिंतन प्रश्न है: यदि आपका कोई करीबी दोस्त अभी बिल्कुल ऐसा ही महसूस कर रहा होता, तो आप उससे क्या कहते?", None, 0, emotion_label, lang
        if lang == "hinglish":
            return "Yahan ek gentle reflection sawaal hai: Agar aapka koi close dost bilkul waisa hi feel kar raha hota jaisa aap abhi kar rahe hain, toh aap unse kya kehte?", None, 0, emotion_label, lang
        return f"Here's a gentle reflection question you can take at your own pace: {REFLECTION_PROMPTS[idx]}", None, 0, emotion_label, lang

    if _CHOICE_EXERCISE.search(text):
        if lang == "hi":
            return "हम इसे बहुत सरल और शांत रख सकते हैं। क्या आप Box Breathing (4-4-4-4), 5-4-3-2-1 Grounding, या Body Scan आज़माना चाहेंगे?", None, 0, emotion_label, lang
        if lang == "hinglish":
            return "Hum ise bilkul simple aur calm rakh sakte hain. Kya aap Box Breathing (4-4-4-4), 5-4-3-2-1 Grounding, ya ek chhota Body Scan try karna chahenge?", None, 0, emotion_label, lang
        return "We can keep it really simple and gentle. Would you like to try Box Breathing (4-4-4-4), 5-4-3-2-1 grounding, or a short body scan?", None, 0, emotion_label, lang

    if _CHOICE_STEP.search(text):
        if lang == "hi":
            return "आज सब कुछ एक साथ सुलझाने की ज़रूरत नहीं है। यहाँ आकर खुद से पूछना ही आपकी ताकत दिखाता है। अभी 5 मिनट का कौन-सा छोटा कदम संभव लगता है?", None, 0, emotion_label, lang
        if lang == "hinglish":
            return "Aaj sab kuch ek saath solve karne ki zaroorat nahi hai. Yahan aakar khud ko check in karna hi aapki himmat dikhata hai. Abhi 5 minute ka kaunsa ek chhota step doable lagta hai?", None, 0, emotion_label, lang
        return (
            "Let's shrink things down so it feels light—you don't have to solve everything today. "
            "Just showing up and checking in with yourself already takes real strength. "
            "What is one tiny, 5-minute step that would feel doable right now?",
            None,
            0,
            emotion_label,
            lang,
        )

    if _CHOICE_VENT.search(text):
        if lang == "hi":
            return "मैं पूरे ध्यान से सुन रहा हूँ—बिना कुछ तुरंत ठीक करने की जल्दी किए आप मन की बात कह सकते हैं। सबसे ज़्यादा क्या भारी लग रहा है?", None, 0, emotion_label, lang
        if lang == "hinglish":
            return "Main dhyan se sun raha hoon—bina kisi pressure ke aap dil ki baat keh sakte hain. Sabse zyada kya baat dil par bhaari lag rahi hai?", None, 0, emotion_label, lang
        return "I'm listening, and you can let it out without worrying about fixing anything yet. What's been weighing on you the most?", None, 0, emotion_label, lang

    # Custom language fallback hint when no external LLM API key is active
    if lang not in ("en", "hi", "hinglish"):
        return (
            f"I hear you, and your feelings matter. For fluent replies in {language_override}, add a free Gemini or Groq key under API Setup in the sidebar—otherwise I'm still right here with you. "
            + _choice_prompt("en"),
            None,
            0,
            emotion_label,
            lang,
        )

    if reflection:
        if lang == "hi":
            reply = f"{reflection} अपनी भावनाओं से भागने की ज़रूरत नहीं है। {_choice_prompt(lang)}"
        elif lang == "hinglish":
            reply = f"{reflection} Apni feelings se bhaagne ki zaroorat nahi hai. {_choice_prompt(lang)}"
        else:
            reply = f"{reflection} You don't have to rush past how this feels. {_choice_prompt(lang)}"
        return reply, None, 0, emotion_label, lang

    if lang == "hi":
        hi_variants = [
            f"यह साझा करने के लिए धन्यवाद—मैं समझता हूँ कि यह बात आपके मन में चल रही है। {_choice_prompt(lang)}",
            "मैं आपकी बात ध्यान से सुन रहा हूँ। अभी जो सबसे भारी या मुश्किल लग रहा है, आप अपने शब्दों में बता सकते हैं—हम एक-एक कदम चलेंगे।",
            "आपकी भावनाएँ मायने रखती हैं, और यहाँ किसी बात की जल्दबाज़ी नहीं है। क्या आप थोड़ा और बताना चाहेंगे कि आज क्या हुआ?",
        ]
        return hi_variants[len(history) % len(hi_variants)], None, 0, emotion_label, lang
    if lang == "hinglish":
        hinglish_variants = [
            f"Yeh share karne ke liye shukriya—main sun raha hoon ki yeh baat aapke mann me chal rahi hai. {_choice_prompt(lang)}",
            "Main dhyan se sun raha hoon. Abhi jo sabse zyada bhaari ya off lag raha hai, aap bina hesitation ke bata sakte hain—kya hua aaj?",
            "Aapki feelings bilkul valid hain, aur yahan koi jaldi nahi hai. Kya aap thoda aur share karna chahenge ya ek chhota calming break lein?",
        ]
        return hinglish_variants[len(history) % len(hinglish_variants)], None, 0, emotion_label, lang

    en_variants = [
        "Thank you for sharing that with me—I hear that this has been sitting on your mind. " + _choice_prompt("en"),
        "I'm really glad you reached out. You don't have to carry all of that silently—what part of it feels heaviest right now?",
        "I'm right here listening, with zero judgment or rush. Would it help to unpack what happened, or take a slow breathing pause together?",
        "That makes a lot of sense to feel shaken by. Take a breath—do you want to keep talking it through, or try one tiny step to lighten today?",
    ]
    return en_variants[len(history) % len(en_variants)], None, 0, emotion_label, lang


def generate_gentle_closing(history: Optional[List[Dict[str, str]]] = None, language: Optional[str] = None) -> str:
    """Create a warm closing message in English, Hindi, or Hinglish."""
    lang = detect_language("", language) if language and language != "auto" else "en"
    if lang == "hi":
        return (
            "विदा लेने से पहले बस इतना कहना चाहता हूँ कि आज खुद के लिए थोड़ा समय निकालना और अपनी बात कहना बहुत हिम्मत की बात है। "
            "खुद के प्रति नरम रहें, और याद रखें कि जब भी मन करे आप यहाँ वापस आ सकते हैं।"
        )
    if lang == "hinglish":
        return (
            "Jaane se pehle bas itna kehna chahta hoon ki aaj khud ke liye waqt nikalna aur apni feelings words me lana sach me care aur himmat ki baat hai. "
            "Apne aap se gentle rahiye, aur jab bhi zaroorat lage aap kabhi bhi wapas aa sakte hain."
        )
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
