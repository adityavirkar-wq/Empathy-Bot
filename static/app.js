/* Empathy Bot — ChatGPT-style calm UI, localStorage persistence, streaming, & mindfulness widgets */

const STORAGE_CHATS_KEY = "empathy_bot_chats_v1";
const STORAGE_ACTIVE_KEY = "empathy_bot_active_chat_v1";
const STORAGE_THEME_KEY = "empathy_bot_theme_v1";
const STORAGE_MOOD_KEY = "empathy_bot_mood_history_v1";
const STORAGE_LANG_KEY = "empathy_bot_lang_v1";
const STORAGE_CUSTOM_LANG_KEY = "empathy_bot_custom_lang_v1";

const UI_TRANSLATIONS = {
  en: {
    heading: "How are you feeling today?",
    placeholder: "Share what's on your mind…",
    wrapUp: "Wrap up gently",
    moodCalm: "Calm",
    moodOkay: "Okay",
    moodSad: "Sad",
    moodAnxious: "Anxious",
    moodFrustrated: "Frustrated",
    cardTalkTitle: "Talk it through",
    cardTalkSub: "Share what's weighing on you at your own pace",
    cardTalkPrompt: "I just want to talk it through and feel heard.",
    cardExTitle: "Try a calming exercise",
    cardExSub: "Step-by-step breathing or gentle grounding",
    cardExPrompt: "I'd like to try a short calming exercise.",
    cardStepTitle: "Small next step",
    cardStepSub: "Shrink today down to one gentle, manageable action",
    cardStepPrompt: "Help me find one small, doable next step.",
    cardRefTitle: "Reflection prompt",
    cardRefSub: "A compassionate question to pause and journal on",
    cardRefPrompt: "Could you give me a gentle reflection prompt?",
  },
  hi: {
    heading: "आज आप कैसा महसूस कर रहे हैं?",
    placeholder: "अपने मन की बात साझा करें…",
    wrapUp: "आराम से समाप्त करें",
    moodCalm: "शांत",
    moodOkay: "ठीक",
    moodSad: "उदास",
    moodAnxious: "चिंतित",
    moodFrustrated: "नाराज़",
    cardTalkTitle: "खुलकर बात करें",
    cardTalkSub: "बिना किसी दबाव के अपने मन की बात कहें",
    cardTalkPrompt: "मैं बस खुलकर बात करना चाहता हूँ ताकि कोई मुझे सुने।",
    cardExTitle: "शांत करने वाला अभ्यास",
    cardExSub: "आसान साँस लेने या ग्राउंडिंग का अभ्यास करें",
    cardExPrompt: "मैं एक छोटा शांत करने वाला अभ्यास आज़माना चाहूँगा।",
    cardStepTitle: "एक छोटा अगला कदम",
    cardStepSub: "आज को एक छोटे, आसान कदम में बदलें",
    cardStepPrompt: "मुझे आज के लिए एक छोटा, आसान कदम ढूँढने में मदद करें।",
    cardRefTitle: "चिंतन प्रश्न",
    cardRefSub: "खुद से जुड़ने के लिए एक शांत सवाल",
    cardRefPrompt: "क्या आप मुझे एक शांत चिंतन प्रश्न दे सकते हैं?",
  },
  hinglish: {
    heading: "Aaj aap kaisa feel kar rahe hain?",
    placeholder: "Apne dil ki baat share karein…",
    wrapUp: "Gentle wrap up",
    moodCalm: "Calm",
    moodOkay: "Theek",
    moodSad: "Udaas",
    moodAnxious: "Pareshan",
    moodFrustrated: "Gussa",
    cardTalkTitle: "Baat share karein",
    cardTalkSub: "Bina kisi pressure ke apne pace par baat karein",
    cardTalkPrompt: "Main bas baat it through karna chahta hoon aur suna jaana chahta hoon.",
    cardExTitle: "Calming exercise try karein",
    cardExSub: "Step-by-step breathing ya grounding",
    cardExPrompt: "Main ek chhota calming exercise try karna chahta hoon.",
    cardStepTitle: "Ek chhota next step",
    cardStepSub: "Aaj ke liye ek simple doable step sochein",
    cardStepPrompt: "Mujhe aaj ke liye ek chhota next step dhundhne me madad karein.",
    cardRefTitle: "Reflection prompt",
    cardRefSub: "Sochne aur likhne ke liye ek gentle sawaal",
    cardRefPrompt: "Kya aap mujhe ek gentle reflection prompt de sakte hain?",
  },
};

const GROUNDING_STEPS = [
  { count: "5", label: "See", prompt: "Look gently around you and notice 5 things you can see right now—even small details like light or texture." },
  { count: "4", label: "Feel", prompt: "Notice 4 things you can physically feel—your feet on the floor, your clothes, or the chair supporting you." },
  { count: "3", label: "Hear", prompt: "Pause and listen for 3 sounds near or far, without judging them." },
  { count: "2", label: "Smell", prompt: "Notice 2 scents in the air right now, or think of 2 calming smells you enjoy." },
  { count: "1", label: "Taste", prompt: "Notice 1 thing you can taste, or take one slow appreciative sip of breath." },
];

const BODY_SCAN_STEPS = [
  { count: "1", label: "Head & Jaw", prompt: "Notice your forehead and jaw. Let your jaw unclench and your brow soften just a little." },
  { count: "2", label: "Neck & Shoulders", prompt: "As you exhale slowly, let your shoulders drop an inch away from your ears." },
  { count: "3", label: "Chest & Breath", prompt: "Notice the gentle rise and fall of your chest or stomach—no need to force your breath." },
  { count: "4", label: "Hands & Feet", prompt: "Feel your hands, legs, and feet resting against whatever is supporting you right now." },
];

const GRATITUDE_STEPS = [
  { count: "1", label: "Small Comfort", prompt: "No forced positivity—what is one tiny comfort from today, like water, warmth, or a quiet minute?" },
  { count: "2", label: "Quiet Strength", prompt: "What is one small thing your mind or body helped you get through recently?" },
  { count: "3", label: "Warm Anchor", prompt: "Think of one person, memory, or place that makes you feel even slightly less alone." },
];

const BREATH_PHASES = [
  { label: "Inhale", cls: "inhale" },
  { label: "Hold", cls: "hold-full" },
  { label: "Exhale", cls: "exhale" },
  { label: "Hold", cls: "hold-empty" },
];

const state = {
  chats: loadJsonStorage(STORAGE_CHATS_KEY, []),
  activeChatId: localStorage.getItem(STORAGE_ACTIVE_KEY) || null,
  moodHistory: loadJsonStorage(STORAGE_MOOD_KEY, []),
  selectedMood: null,
  language: localStorage.getItem(STORAGE_LANG_KEY) || "auto",
  customLanguage: localStorage.getItem(STORAGE_CUSTOM_LANG_KEY) || "",
  hasBackend: false,
  providerOverride: sessionStorage.getItem("empathy_provider") || "",
  apiKeyOverride: sessionStorage.getItem("empathy_api_key") || "",
  isBusy: false,
  breathingTimer: null,
  breathingPaused: false,
  breathingPhaseIdx: 0,
  breathingSecLeft: 4,
};

const appLayout = document.getElementById("appLayout");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const chatHistoryList = document.getElementById("chatHistoryList");
const emptyState = document.getElementById("emptyState");
const conversationColumn = document.getElementById("conversationColumn");
const scrollRegion = document.getElementById("scrollRegion");
const scrollBottomBtn = document.getElementById("scrollBottomBtn");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const chatForm = document.getElementById("chatForm");
const providerBadge = document.getElementById("providerBadge");
const dailyQuoteText = document.getElementById("dailyQuoteText");
const moodFeedbackText = document.getElementById("moodFeedbackText");
const emptyMoodSvg = document.getElementById("emptyMoodSvg");
const modalMoodSvg = document.getElementById("modalMoodSvg");
const moodChartSummary = document.getElementById("moodChartSummary");

const insertBreathingBtn = document.getElementById("insertBreathingBtn");
const insertGroundingBtn = document.getElementById("insertGroundingBtn");
const insertBodyScanBtn = document.getElementById("insertBodyScanBtn");
const insertGratitudeBtn = document.getElementById("insertGratitudeBtn");
const insertNextStepBtn = document.getElementById("insertNextStepBtn");
const languageSelect = document.getElementById("languageSelect");
const customLangInput = document.getElementById("customLangInput");

function getEffectiveLanguage() {
  if (state.language === "custom") {
    return state.customLanguage.trim() || "auto";
  }
  return state.language || "auto";
}

function applyUiLanguage() {
  const key = UI_TRANSLATIONS[state.language] ? state.language : "en";
  const dict = UI_TRANSLATIONS[key];
  const headingEl = document.getElementById("emptyHeading");
  const wrapBtn = document.getElementById("wrapUpBtn");
  if (headingEl) headingEl.textContent = dict.heading;
  if (messageInput) messageInput.placeholder = dict.placeholder;
  if (wrapBtn) wrapBtn.textContent = dict.wrapUp;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (dict[k]) el.textContent = dict[k];
  });

  const promptMap = {
    talk: dict.cardTalkPrompt,
    exercise: dict.cardExPrompt,
    step: dict.cardStepPrompt,
    reflect: dict.cardRefPrompt,
  };
  document.querySelectorAll(".suggestion-card").forEach((card) => {
    const type = card.dataset.card;
    if (type && promptMap[type]) card.dataset.prompt = promptMap[type];
  });
}

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveChats() {
  localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(state.chats));
  if (state.activeChatId) {
    localStorage.setItem(STORAGE_ACTIVE_KEY, state.activeChatId);
  } else {
    localStorage.removeItem(STORAGE_ACTIVE_KEY);
  }
}

function getActiveChat() {
  return state.chats.find((c) => c.id === state.activeChatId) || null;
}

function createChatSession() {
  const chat = {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: "New reflection",
    messages: [],
    activeExercise: null,
    exerciseStep: 0,
    crisisFlagged: false,
    widgets: [],
    updatedAt: Date.now(),
  };
  state.chats.unshift(chat);
  state.activeChatId = chat.id;
  saveChats();
  return chat;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInlineMarkdown(escapedLine) {
  return escapedLine
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function renderMarkdownSafe(text) {
  const escaped = escapeHtml(text || "");
  const lines = escaped.split(/\r?\n/);
  const html = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { html.push("</ul>"); inUl = false; }
    if (inOl) { html.push("</ol>"); inOl = false; }
  };

  for (const line of lines) {
    const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (ulMatch) {
      if (inOl) { html.push("</ol>"); inOl = false; }
      if (!inUl) { html.push("<ul>"); inUl = true; }
      html.push(`<li>${formatInlineMarkdown(ulMatch[1])}</li>`);
    } else if (olMatch) {
      if (inUl) { html.push("</ul>"); inUl = false; }
      if (!inOl) { html.push("<ol>"); inOl = true; }
      html.push(`<li>${formatInlineMarkdown(olMatch[1])}</li>`);
    } else if (!line.trim()) {
      closeLists();
    } else {
      closeLists();
      html.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }
  closeLists();
  return html.join("") || `<p>${escapeHtml(text)}</p>`;
}

function applyTheme(theme) {
  const chosen = theme || localStorage.getItem(STORAGE_THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", chosen);
  localStorage.setItem(STORAGE_THEME_KEY, chosen);
  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");
  if (chosen === "dark") {
    icon.textContent = "☀️";
    label.textContent = "Light mode";
  } else {
    icon.textContent = "🌙";
    label.textContent = "Dark mode";
  }
}

function renderSidebarHistory() {
  chatHistoryList.innerHTML = "";
  if (!state.chats.length) {
    const empty = document.createElement("p");
    empty.className = "privacy-note";
    empty.textContent = "No saved chats yet.";
    chatHistoryList.appendChild(empty);
    return;
  }

  state.chats.forEach((chat) => {
    const row = document.createElement("div");
    row.className = `chat-item ${chat.id === state.activeChatId ? "active" : ""}`;
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `Open chat ${chat.title}`);

    const titleSpan = document.createElement("span");
    titleSpan.className = "chat-item-title";
    titleSpan.textContent = chat.title;

    const actions = document.createElement("div");
    actions.className = "chat-item-actions";

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "mini-icon-btn";
    renameBtn.textContent = "✎";
    renameBtn.title = "Rename chat";
    renameBtn.setAttribute("aria-label", "Rename chat");
    renameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = prompt("Rename chat:", chat.title);
      if (next && next.trim()) {
        chat.title = next.trim().slice(0, 50);
        saveChats();
        renderSidebarHistory();
      }
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "mini-icon-btn";
    deleteBtn.textContent = "🗑";
    deleteBtn.title = "Delete chat";
    deleteBtn.setAttribute("aria-label", "Delete chat");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.chats = state.chats.filter((c) => c.id !== chat.id);
      if (state.activeChatId === chat.id) {
        state.activeChatId = state.chats[0]?.id || null;
      }
      saveChats();
      renderCurrentChat();
      renderSidebarHistory();
    });

    actions.append(renameBtn, deleteBtn);
    row.append(titleSpan, actions);

    const openChat = () => {
      state.activeChatId = chat.id;
      saveChats();
      closeMobileSidebar();
      renderCurrentChat();
      renderSidebarHistory();
    };
    row.addEventListener("click", openChat);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openChat();
      }
    });

    chatHistoryList.appendChild(row);
  });
}

function updateExerciseToolsAvailability(crisisFlagged) {
  const disabled = Boolean(crisisFlagged);
  [insertBreathingBtn, insertGroundingBtn, insertBodyScanBtn, insertGratitudeBtn, insertNextStepBtn].forEach((btn) => {
    if (btn) btn.disabled = disabled;
  });
}

function renderCurrentChat() {
  stopBreathingTimer();
  const chat = getActiveChat();
  conversationColumn.innerHTML = "";

  if (!chat || (!chat.messages.length && !(chat.widgets || []).length)) {
    emptyState.classList.remove("hidden");
    conversationColumn.classList.add("hidden");
    updateExerciseToolsAvailability(false);
    renderMoodChart(emptyMoodSvg, 260, 72);
    return;
  }

  emptyState.classList.add("hidden");
  conversationColumn.classList.remove("hidden");
  updateExerciseToolsAvailability(chat.crisisFlagged);

  chat.messages.forEach((msg, idx) => {
    if (msg.role === "user") {
      appendUserRow(msg.content);
    } else {
      appendBotRow(msg, idx, false);
    }
  });

  if (!chat.crisisFlagged && chat.widgets) {
    chat.widgets.forEach((w) => {
      if (w === "breathing") renderInlineBreathingCard();
      if (w === "grounding") renderInlineGroundingCard();
      if (w === "body_scan") renderInlineStepCard("body_scan", "Gentle Body Scan", BODY_SCAN_STEPS, "Checking in with your body takes care and patience.");
      if (w === "gratitude") renderInlineStepCard("gratitude", "Gratitude Reflection", GRATITUDE_STEPS, "Noticing small honest anchors shows quiet resilience.");
      if (w === "next_step") renderInlineNextStepCard();
    });
  }

  scrollToBottom(false);
}

function appendUserRow(text) {
  const row = document.createElement("div");
  row.className = "msg-row user";
  const bubble = document.createElement("div");
  bubble.className = "user-bubble";
  bubble.textContent = text;
  row.appendChild(bubble);
  conversationColumn.appendChild(row);
}

function appendBotRow(msgObj, msgIndex, streamWords) {
  const row = document.createElement("div");
  row.className = "msg-row bot";

  const avatar = document.createElement("div");
  avatar.className = "bot-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = "🌿";

  const body = document.createElement("div");
  body.className = "bot-body";

  if (msgObj.detectedEmotion) {
    const emoPill = document.createElement("div");
    emoPill.className = "emotion-pill";
    emoPill.textContent = `💭 ${msgObj.detectedEmotion}`;
    body.appendChild(emoPill);
  }

  const content = document.createElement("div");
  content.className = "bot-content";
  body.appendChild(content);

  if (msgObj.isCrisis) {
    const crisisCard = buildCrisisCard();
    body.appendChild(crisisCard);
  }

  const actions = document.createElement("div");
  actions.className = "bot-actions";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "msg-action-btn";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(msgObj.content);
      copyBtn.textContent = "Copied!";
      setTimeout(() => { copyBtn.textContent = "Copy"; }, 1400);
    } catch {
      copyBtn.textContent = "Copy failed";
    }
  });

  const regenBtn = document.createElement("button");
  regenBtn.type = "button";
  regenBtn.className = "msg-action-btn";
  regenBtn.textContent = "Regenerate";
  regenBtn.addEventListener("click", () => regenerateReply(msgIndex));

  const upBtn = document.createElement("button");
  upBtn.type = "button";
  upBtn.className = `msg-action-btn ${msgObj.rating === "up" ? "active" : ""}`;
  upBtn.textContent = "👍";
  upBtn.setAttribute("aria-label", "Thumbs up");
  upBtn.addEventListener("click", () => submitFeedback(msgObj, "up", upBtn, downBtn));

  const downBtn = document.createElement("button");
  downBtn.type = "button";
  downBtn.className = `msg-action-btn ${msgObj.rating === "down" ? "active" : ""}`;
  downBtn.textContent = "👎";
  downBtn.setAttribute("aria-label", "Thumbs down");
  downBtn.addEventListener("click", () => submitFeedback(msgObj, "down", upBtn, downBtn));

  actions.append(copyBtn, regenBtn, upBtn, downBtn);
  body.appendChild(actions);

  const chat = getActiveChat();
  const isLatestBot = chat && msgIndex === chat.messages.length - 1;
  if (isLatestBot && !msgObj.isCrisis && !chat.crisisFlagged) {
    document.querySelectorAll(".quick-replies-row").forEach((el) => el.remove());
    const quickRow = document.createElement("div");
    quickRow.className = "quick-replies-row";
    const quickOptions = [
      { label: "💬 Talk it through", action: () => sendMessage("I'd like to talk through what's weighing on me.") },
      { label: "🫧 Box Breathing", action: () => openExerciseInChat("breathing") },
      { label: "🌱 5-4-3-2-1 Grounding", action: () => openExerciseInChat("grounding") },
      { label: "👣 Small Next Step", action: () => openExerciseInChat("next_step") },
    ];
    quickOptions.forEach((opt) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "quick-reply-chip";
      chip.textContent = opt.label;
      chip.addEventListener("click", opt.action);
      quickRow.appendChild(chip);
    });
    body.appendChild(quickRow);
  }

  row.append(avatar, body);
  conversationColumn.appendChild(row);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!streamWords || reducedMotion) {
    content.innerHTML = renderMarkdownSafe(msgObj.content);
    scrollToBottom(true);
    return;
  }

  // Fast, smooth word-by-word streaming effect
  const words = msgObj.content.split(/(\s+)/);
  let cursor = 0;
  let built = "";
  const timer = setInterval(() => {
    const chunk = words.slice(cursor, cursor + 5).join("");
    built += chunk;
    cursor += 5;
    content.innerHTML = renderMarkdownSafe(built);
    scrollToBottom(false);
    if (cursor >= words.length) {
      clearInterval(timer);
      content.innerHTML = renderMarkdownSafe(msgObj.content);
    }
  }, 10);
}

function buildCrisisCard() {
  const card = document.createElement("div");
  card.className = "crisis-card";
  card.setAttribute("role", "alert");
  card.innerHTML = `
    <h3>You matter, and immediate support is available</h3>
    <p>Please pause any exercises and connect with someone who can help right now—India Tele-MANAS (24/7, free): <strong>14416</strong> or <strong>1-800-891-4416</strong>, or your local emergency number.</p>
    <div class="crisis-actions">
      <a class="call-btn" href="tel:14416">Call Tele-MANAS 14416</a>
      <a class="call-btn secondary" href="tel:18008914416">Call 1-800-891-4416</a>
    </div>
  `;
  return card;
}

function appendTypingIndicator() {
  const row = document.createElement("div");
  row.className = "msg-row bot";
  row.innerHTML = `
    <div class="bot-avatar" aria-hidden="true">🌿</div>
    <div class="bot-body">
      <div class="typing-dots" aria-label="Empathy Bot is typing">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  conversationColumn.appendChild(row);
  scrollToBottom(true);
  return row;
}

async function submitFeedback(msgObj, rating, upBtn, downBtn) {
  msgObj.rating = rating;
  upBtn.classList.toggle("active", rating === "up");
  downBtn.classList.toggle("active", rating === "down");
  saveChats();
  if (!state.hasBackend) return;
  try {
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, message_id: msgObj.id || "" }),
    });
  } catch {
    // Feedback UI state remains saved locally
  }
}

async function sendMessage(text, options = {}) {
  const cleaned = text.trim();
  if (!cleaned || state.isBusy) return;

  let chat = getActiveChat();
  if (!chat) chat = createChatSession();

  if (!chat.messages.length) {
    chat.title = cleaned.length > 38 ? `${cleaned.slice(0, 38)}…` : cleaned;
  }

  emptyState.classList.add("hidden");
  conversationColumn.classList.remove("hidden");

  const historyForServer = chat.messages.map((m) => ({ role: m.role, content: m.content }));
  if (!options.skipUserAppend) {
    chat.messages.push({ id: `m_${Date.now()}`, role: "user", content: cleaned });
    appendUserRow(cleaned);
  }

  chat.updatedAt = Date.now();
  saveChats();
  renderSidebarHistory();

  state.isBusy = true;
  updateSendDisabled();
  const typingRow = appendTypingIndicator();

  try {
    let data = null;
    if (state.hasBackend) {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: cleaned,
          history: historyForServer,
          active_exercise: chat.activeExercise,
          exercise_step: chat.exerciseStep,
          provider: state.providerOverride || undefined,
          api_key: state.apiKeyOverride || undefined,
          mood: state.selectedMood || undefined,
          language: getEffectiveLanguage(),
        }),
      });
      const isJson = (res.headers.get("content-type") || "").includes("application/json");
      if (isJson) {
        data = await res.json();
        if (!res.ok) {
          typingRow.remove();
          const errMsg = { id: `m_${Date.now()}`, role: "assistant", content: data.error || "Something went gently wrong." };
          chat.messages.push(errMsg);
          appendBotRow(errMsg, chat.messages.length - 1, true);
          saveChats();
          return;
        }
      }
    }

    if (!data && window.EmpathyLocalEngine) {
      data = await window.EmpathyLocalEngine.processTurn({
        message: cleaned,
        history: historyForServer,
        activeExercise: chat.activeExercise,
        exerciseStep: chat.exerciseStep,
        provider: state.providerOverride,
        apiKey: state.apiKeyOverride,
        mood: state.selectedMood,
        language: getEffectiveLanguage(),
      });
    }

    typingRow.remove();

    const isCrisis = data.safety_category === "crisis";
    chat.activeExercise = data.active_exercise;
    chat.exerciseStep = data.exercise_step || 0;

    if (isCrisis) {
      chat.crisisFlagged = true;
      chat.widgets = [];
      stopBreathingTimer();
      document.querySelectorAll(".exercise-inline-card, .quick-replies-row").forEach((el) => el.remove());
      updateExerciseToolsAvailability(true);
    }

    const botMsg = {
      id: `m_${Date.now()}`,
      role: "assistant",
      content: data.reply,
      isCrisis,
      detectedEmotion: data.detected_emotion || null,
    };
    chat.messages.push(botMsg);
    saveChats();
    appendBotRow(botMsg, chat.messages.length - 1, true);

    if (!isCrisis && options.openExerciseWidget === "box_breathing") {
      openExerciseInChat("breathing");
    }

    if (data.provider_used && data.provider_used !== "safety-guardrail") {
      providerBadge.textContent = data.provider_used;
    }
  } catch {
    typingRow.remove();
    const offlineMsg = {
      id: `m_${Date.now()}`,
      role: "assistant",
      content: "I lost connection with the local server for a moment. Please try again in a second.",
    };
    chat.messages.push(offlineMsg);
    appendBotRow(offlineMsg, chat.messages.length - 1, false);
  } finally {
    state.isBusy = false;
    updateSendDisabled();
    messageInput.focus();
  }
}

async function regenerateReply(botMsgIndex) {
  const chat = getActiveChat();
  if (!chat || state.isBusy) return;
  let userPrompt = null;
  for (let i = botMsgIndex - 1; i >= 0; i -= 1) {
    if (chat.messages[i].role === "user") {
      userPrompt = chat.messages[i].content;
      chat.messages = chat.messages.slice(0, i + 1);
      break;
    }
  }
  if (!userPrompt) return;
  saveChats();
  renderCurrentChat();
  await sendMessage(userPrompt, { skipUserAppend: true });
}

/* Inline 4-4-4-4 Breathing Card */
function openExerciseInChat(type) {
  const chat = getActiveChat() || createChatSession();
  if (chat.crisisFlagged) return;
  emptyState.classList.add("hidden");
  conversationColumn.classList.remove("hidden");
  if (!chat.widgets) chat.widgets = [];
  if (!chat.widgets.includes(type)) {
    chat.widgets.push(type);
    saveChats();
    if (type === "breathing") renderInlineBreathingCard();
    if (type === "grounding") renderInlineGroundingCard();
    if (type === "body_scan") renderInlineStepCard("body_scan", "Gentle Body Scan", BODY_SCAN_STEPS, "Checking in with your body takes care and patience.");
    if (type === "gratitude") renderInlineStepCard("gratitude", "Gratitude Reflection", GRATITUDE_STEPS, "Noticing small honest anchors shows quiet resilience.");
    if (type === "next_step") renderInlineNextStepCard();
    renderSidebarHistory();
  }
  scrollToBottom(true);
}

function renderInlineBreathingCard() {
  if (document.getElementById("inlineBreathingCard")) return;
  const card = document.createElement("div");
  card.className = "inline-card exercise-inline-card";
  card.id = "inlineBreathingCard";
  card.innerHTML = `
    <div class="inline-card-header">
      <h3>Box Breathing (4-4-4-4)</h3>
      <button class="mini-icon-btn" type="button" id="closeBreathingCardBtn" aria-label="Remove breathing card">✕</button>
    </div>
    <div class="breathing-visual-wrap">
      <div class="breath-circle" id="breathCircle">
        <div class="breath-inner">
          <span class="breath-phase-label" id="breathPhaseLabel">Ready</span>
          <span class="breath-timer-label" id="breathTimerLabel">4s</span>
        </div>
      </div>
      <div class="inline-card-controls">
        <button class="primary-btn" type="button" id="breathStartBtn">Start</button>
        <button class="ghost-btn" type="button" id="breathPauseBtn">Pause</button>
        <button class="ghost-btn" type="button" id="breathStopBtn">Stop</button>
      </div>
    </div>
  `;
  conversationColumn.appendChild(card);

  document.getElementById("breathStartBtn").addEventListener("click", startBreathingTimer);
  document.getElementById("breathPauseBtn").addEventListener("click", pauseBreathingTimer);
  document.getElementById("breathStopBtn").addEventListener("click", stopBreathingTimer);
  document.getElementById("closeBreathingCardBtn").addEventListener("click", () => {
    stopBreathingTimer();
    card.remove();
    const chat = getActiveChat();
    if (chat) {
      chat.widgets = (chat.widgets || []).filter((w) => w !== "breathing");
      saveChats();
    }
  });
}

function updateBreathingVisual() {
  const circle = document.getElementById("breathCircle");
  const phaseEl = document.getElementById("breathPhaseLabel");
  const timerEl = document.getElementById("breathTimerLabel");
  if (!circle || !phaseEl || !timerEl) return;
  const phase = BREATH_PHASES[state.breathingPhaseIdx];
  circle.className = `breath-circle ${phase.cls}`;
  phaseEl.textContent = phase.label;
  timerEl.textContent = `${state.breathingSecLeft}s`;
}

function startBreathingTimer() {
  if (state.breathingTimer) return;
  if (!state.breathingPaused) {
    state.breathingPhaseIdx = 0;
    state.breathingSecLeft = 4;
  }
  state.breathingPaused = false;
  updateBreathingVisual();
  state.breathingTimer = setInterval(() => {
    state.breathingSecLeft -= 1;
    if (state.breathingSecLeft <= 0) {
      state.breathingPhaseIdx = (state.breathingPhaseIdx + 1) % BREATH_PHASES.length;
      state.breathingSecLeft = 4;
    }
    updateBreathingVisual();
  }, 1000);
}

function pauseBreathingTimer() {
  if (state.breathingTimer) {
    clearInterval(state.breathingTimer);
    state.breathingTimer = null;
    state.breathingPaused = true;
  }
}

function stopBreathingTimer() {
  if (state.breathingTimer) {
    clearInterval(state.breathingTimer);
    state.breathingTimer = null;
  }
  state.breathingPaused = false;
  state.breathingPhaseIdx = 0;
  state.breathingSecLeft = 4;
  const circle = document.getElementById("breathCircle");
  const phaseEl = document.getElementById("breathPhaseLabel");
  const timerEl = document.getElementById("breathTimerLabel");
  if (circle) circle.className = "breath-circle";
  if (phaseEl) phaseEl.textContent = "Ready";
  if (timerEl) timerEl.textContent = "4s";
}

/* Inline Step-by-Step Mindfulness Card */
function renderInlineStepCard(widgetKey, title, steps, closingText) {
  const cardId = `inline_${widgetKey}_card`;
  if (document.getElementById(cardId)) return;
  let stepIdx = 0;
  const card = document.createElement("div");
  card.className = "inline-card exercise-inline-card";
  card.id = cardId;

  const drawStep = () => {
    const done = stepIdx >= steps.length;
    const step = steps[Math.min(stepIdx, steps.length - 1)];
    card.innerHTML = `
      <div class="inline-card-header">
        <h3>${title}</h3>
        <button class="mini-icon-btn" type="button" id="close_${widgetKey}_btn" aria-label="Remove ${title} card">✕</button>
      </div>
      ${
        done
          ? `<p class="grounding-prompt">${closingText}</p>
             <div class="inline-card-controls">
               <button class="ghost-btn" type="button" id="restart_${widgetKey}_btn">Start again</button>
             </div>`
          : `<div class="grounding-progress">Step ${stepIdx + 1} of ${steps.length} · ${step.label}</div>
             <p class="grounding-prompt">${step.prompt}</p>
             <div class="inline-card-controls">
               <button class="primary-btn" type="button" id="next_${widgetKey}_btn">${stepIdx === steps.length - 1 ? "Finish" : "Next step →"}</button>
             </div>`
      }
    `;
    card.querySelector(`#close_${widgetKey}_btn`).addEventListener("click", () => {
      card.remove();
      const chat = getActiveChat();
      if (chat) {
        chat.widgets = (chat.widgets || []).filter((w) => w !== widgetKey);
        saveChats();
      }
    });
    const nextBtn = card.querySelector(`#next_${widgetKey}_btn`);
    if (nextBtn) nextBtn.addEventListener("click", () => { stepIdx += 1; drawStep(); });
    const restartBtn = card.querySelector(`#restart_${widgetKey}_btn`);
    if (restartBtn) restartBtn.addEventListener("click", () => { stepIdx = 0; drawStep(); });
  };

  drawStep();
  conversationColumn.appendChild(card);
}

function renderInlineGroundingCard() {
  renderInlineStepCard(
    "grounding",
    "5-4-3-2-1 Grounding",
    GROUNDING_STEPS,
    "You anchored yourself right back into the present moment. Take one soft breath here."
  );
}

/* Inline Small Next Step Card */
function renderInlineNextStepCard() {
  if (document.getElementById("inline_next_step_card")) return;
  const card = document.createElement("div");
  card.className = "inline-card exercise-inline-card";
  card.id = "inline_next_step_card";
  card.innerHTML = `
    <div class="inline-card-header">
      <h3>👣 One Small, Doable Next Step</h3>
      <button class="mini-icon-btn" type="button" id="closeNextStepBtn" aria-label="Remove next step card">✕</button>
    </div>
    <p class="grounding-prompt">Pick just one tiny 5-minute action for today—no pressure to finish everything.</p>
    <div class="step-card-form" id="stepCardForm">
      <input class="field-input" id="tinyStepInput" type="text" placeholder="e.g., Drink a glass of water or stretch for 2 mins" />
      <button class="primary-btn" type="button" id="markStepDoneBtn">Mark Done ✓</button>
    </div>
    <div class="step-celebration hidden" id="stepCelebration"></div>
  `;
  conversationColumn.appendChild(card);

  card.querySelector("#closeNextStepBtn").addEventListener("click", () => {
    card.remove();
    const chat = getActiveChat();
    if (chat) {
      chat.widgets = (chat.widgets || []).filter((w) => w !== "next_step");
      saveChats();
    }
  });

  card.querySelector("#markStepDoneBtn").addEventListener("click", () => {
    const val = card.querySelector("#tinyStepInput").value.trim() || "showing up for yourself";
    const cel = card.querySelector("#stepCelebration");
    cel.textContent = `Small win celebrated! Taking "${val}" one tiny step at a time counts.`;
    cel.classList.remove("hidden");
  });
}

/* 7-Day Mood History SVG Chart */
function logMoodCheckIn(moodLabel, score, emoji) {
  const today = new Date().toISOString().slice(0, 10);
  const existingIdx = state.moodHistory.findIndex((entry) => entry.date === today);
  const record = { date: today, mood: moodLabel, score: Number(score), emoji };
  if (existingIdx >= 0) {
    state.moodHistory[existingIdx] = record;
  } else {
    state.moodHistory.push(record);
  }
  state.moodHistory = state.moodHistory.slice(-14);
  localStorage.setItem(STORAGE_MOOD_KEY, JSON.stringify(state.moodHistory));
  state.selectedMood = `${emoji} ${moodLabel}`;
  moodFeedbackText.textContent = `Checked in: ${emoji} ${moodLabel}`;
  renderMoodChart(emptyMoodSvg, 260, 72);
  renderMoodChart(modalMoodSvg, 340, 120);
}

function renderMoodChart(svgEl, width, height) {
  if (!svgEl) return;
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const found = state.moodHistory.find((m) => m.date === iso);
    days.push({
      label: d.toLocaleDateString(undefined, { weekday: "narrow" }),
      score: found ? found.score : null,
      emoji: found ? found.emoji : "·",
    });
  }

  const loggedCount = days.filter((d) => d.score !== null).length;
  if (moodChartSummary) {
    moodChartSummary.textContent = loggedCount ? `${loggedCount}/7 days logged` : "Tap a mood above to log today";
  }

  const padX = 20;
  const topY = 14;
  const bottomY = height - 22;
  const spanX = (width - padX * 2) / 6;

  const points = [];
  const dots = [];
  const labels = [];

  days.forEach((d, i) => {
    const x = padX + i * spanX;
    labels.push(`<text x="${x}" y="${height - 5}" text-anchor="middle" fill="var(--text-muted)" font-size="10">${d.label}</text>`);
    if (d.score !== null) {
      const y = bottomY - ((d.score - 1) / 4) * (bottomY - topY);
      points.push(`${x},${y}`);
      dots.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="var(--accent)" />`);
      dots.push(`<text x="${x}" y="${y - 8}" text-anchor="middle" font-size="10">${d.emoji}</text>`);
    } else {
      dots.push(`<circle cx="${x}" cy="${(topY + bottomY) / 2}" r="2.5" fill="var(--border)" />`);
    }
  });

  const polyline = points.length >= 2
    ? `<polyline fill="none" stroke="var(--lavender)" stroke-width="2" stroke-linecap="round" points="${points.join(" ")}" />`
    : "";

  svgEl.innerHTML = `
    <line x1="${padX}" y1="${bottomY}" x2="${width - padX}" y2="${bottomY}" stroke="var(--border)" stroke-width="1" />
    ${polyline}
    ${dots.join("")}
    ${labels.join("")}
  `;
}

function scrollToBottom(smooth) {
  scrollRegion.scrollTo({
    top: scrollRegion.scrollHeight,
    behavior: smooth ? "smooth" : "auto",
  });
}

function updateSendDisabled() {
  sendBtn.disabled = state.isBusy || !messageInput.value.trim();
}

function closeMobileSidebar() {
  appLayout.classList.remove("sidebar-open");
  sidebarBackdrop.classList.add("hidden");
}

/* Event Bindings */
document.getElementById("sidebarToggleBtn").addEventListener("click", () => {
  if (window.innerWidth <= 820) {
    const open = appLayout.classList.toggle("sidebar-open");
    sidebarBackdrop.classList.toggle("hidden", !open);
  } else {
    appLayout.classList.toggle("sidebar-collapsed");
  }
});

document.getElementById("closeSidebarBtn").addEventListener("click", closeMobileSidebar);
sidebarBackdrop.addEventListener("click", closeMobileSidebar);

document.getElementById("newChatBtn").addEventListener("click", () => {
  state.activeChatId = null;
  state.selectedMood = null;
  moodFeedbackText.textContent = "";
  document.querySelectorAll(".mood-chip").forEach((b) => b.classList.remove("selected"));
  saveChats();
  closeMobileSidebar();
  renderCurrentChat();
  renderSidebarHistory();
  messageInput.focus();
});

document.getElementById("clearAllChatsBtn").addEventListener("click", () => {
  if (!state.chats.length) return;
  state.chats = [];
  state.activeChatId = null;
  saveChats();
  renderCurrentChat();
  renderSidebarHistory();
});

document.getElementById("themeToggleBtn").addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
});

document.querySelectorAll(".mood-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mood-chip").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    logMoodCheckIn(btn.dataset.mood, btn.dataset.score, btn.dataset.emoji);
  });
});

document.querySelectorAll(".suggestion-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    sendMessage(btn.dataset.prompt || "", { openExerciseWidget: btn.dataset.exercise });
  });
});

insertBreathingBtn.addEventListener("click", () => {
  closeMobileSidebar();
  openExerciseInChat("breathing");
});

insertGroundingBtn.addEventListener("click", () => {
  closeMobileSidebar();
  openExerciseInChat("grounding");
});

insertBodyScanBtn.addEventListener("click", () => {
  closeMobileSidebar();
  openExerciseInChat("body_scan");
});

insertGratitudeBtn.addEventListener("click", () => {
  closeMobileSidebar();
  openExerciseInChat("gratitude");
});

insertNextStepBtn.addEventListener("click", () => {
  closeMobileSidebar();
  openExerciseInChat("next_step");
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = messageInput.value;
  messageInput.value = "";
  messageInput.style.height = "auto";
  updateSendDisabled();
  sendMessage(val);
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 160)}px`;
  updateSendDisabled();
});

messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) chatForm.requestSubmit();
  }
});

scrollRegion.addEventListener("scroll", () => {
  const distanceFromBottom = scrollRegion.scrollHeight - scrollRegion.scrollTop - scrollRegion.clientHeight;
  scrollBottomBtn.classList.toggle("hidden", distanceFromBottom < 120);
});

scrollBottomBtn.addEventListener("click", () => scrollToBottom(true));

document.getElementById("wrapUpBtn").addEventListener("click", async () => {
  const chat = getActiveChat();
  if (!chat || !chat.messages.length || state.isBusy) return;
  state.isBusy = true;
  const typingRow = appendTypingIndicator();
  try {
    let data = null;
    if (state.hasBackend) {
      const res = await fetch("/api/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          history: chat.messages.map((m) => ({ role: m.role, content: m.content })),
          provider: state.providerOverride || undefined,
          api_key: state.apiKeyOverride || undefined,
          language: getEffectiveLanguage(),
        }),
      });
      if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
        data = await res.json();
      }
    }
    if (!data && window.EmpathyLocalEngine) {
      data = window.EmpathyLocalEngine.closeConversation(getEffectiveLanguage());
    }
    typingRow.remove();
    const botMsg = { id: `m_${Date.now()}`, role: "assistant", content: data.reply };
    chat.messages.push(botMsg);
    saveChats();
    appendBotRow(botMsg, chat.messages.length - 1, true);
  } catch {
    typingRow.remove();
  } finally {
    state.isBusy = false;
  }
});

/* Modals */
const settingsModal = document.getElementById("settingsModal");
const infoModal = document.getElementById("infoModal");
const aboutModal = document.getElementById("aboutModal");
const moodModal = document.getElementById("moodModal");
const providerSelect = document.getElementById("providerSelect");
const apiKeyInput = document.getElementById("apiKeyInput");

document.getElementById("settingsBtn").addEventListener("click", () => {
  closeMobileSidebar();
  providerSelect.value = state.providerOverride;
  apiKeyInput.value = state.apiKeyOverride;
  settingsModal.classList.remove("hidden");
});
document.getElementById("closeSettingsBtn").addEventListener("click", () => settingsModal.classList.add("hidden"));
document.getElementById("saveSettingsBtn").addEventListener("click", () => {
  state.providerOverride = providerSelect.value;
  state.apiKeyOverride = apiKeyInput.value.trim();
  sessionStorage.setItem("empathy_provider", state.providerOverride);
  sessionStorage.setItem("empathy_api_key", state.apiKeyOverride);
  providerBadge.textContent = state.providerOverride ? `${state.providerOverride} (session)` : "Auto";
  settingsModal.classList.add("hidden");
});
document.getElementById("clearKeyBtn").addEventListener("click", () => {
  state.providerOverride = "";
  state.apiKeyOverride = "";
  providerSelect.value = "";
  apiKeyInput.value = "";
  sessionStorage.removeItem("empathy_provider");
  sessionStorage.removeItem("empathy_api_key");
  settingsModal.classList.add("hidden");
});

document.getElementById("infoBtn").addEventListener("click", () => {
  closeMobileSidebar();
  infoModal.classList.remove("hidden");
});
document.getElementById("closeInfoBtn").addEventListener("click", () => infoModal.classList.add("hidden"));
document.getElementById("closeInfoConfirmBtn").addEventListener("click", () => infoModal.classList.add("hidden"));

document.getElementById("aboutBtn").addEventListener("click", () => {
  closeMobileSidebar();
  aboutModal.classList.remove("hidden");
});
document.getElementById("closeAboutBtn").addEventListener("click", () => aboutModal.classList.add("hidden"));
document.getElementById("closeAboutConfirmBtn").addEventListener("click", () => aboutModal.classList.add("hidden"));

document.getElementById("openMoodChartBtn").addEventListener("click", () => {
  closeMobileSidebar();
  renderMoodChart(modalMoodSvg, 340, 120);
  moodModal.classList.remove("hidden");
});
document.getElementById("closeMoodModalBtn").addEventListener("click", () => moodModal.classList.add("hidden"));
document.getElementById("closeMoodConfirmBtn").addEventListener("click", () => moodModal.classList.add("hidden"));

[settingsModal, infoModal, aboutModal, moodModal].forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeMobileSidebar();
    [settingsModal, infoModal, aboutModal, moodModal].forEach((m) => m.classList.add("hidden"));
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 820) {
    closeMobileSidebar();
  }
});

languageSelect.addEventListener("change", () => {
  state.language = languageSelect.value;
  localStorage.setItem(STORAGE_LANG_KEY, state.language);
  customLangInput.classList.toggle("hidden", state.language !== "custom");
  if (state.language === "custom") customLangInput.focus();
  applyUiLanguage();
});

customLangInput.addEventListener("input", () => {
  state.customLanguage = customLangInput.value;
  localStorage.setItem(STORAGE_CUSTOM_LANG_KEY, state.customLanguage);
});

async function bootstrap() {
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "dark");
  languageSelect.value = state.language;
  customLangInput.value = state.customLanguage;
  customLangInput.classList.toggle("hidden", state.language !== "custom");
  applyUiLanguage();
  renderSidebarHistory();
  renderCurrentChat();
  renderMoodChart(emptyMoodSvg, 260, 72);
  try {
    const res = await fetch("/api/health");
    const isJson = (res.headers.get("content-type") || "").includes("application/json");
    if (!res.ok || !isJson) throw new Error("Static hosting mode");
    const data = await res.json();
    state.hasBackend = true;
    if (data.daily_quote?.quote) {
      dailyQuoteText.textContent = data.daily_quote.quote;
    }
    if (!state.providerOverride) {
      providerBadge.textContent = data.provider === "fallback" ? "Local Compassion Engine" : `${data.provider} (${data.model})`;
    }
  } catch {
    state.hasBackend = false;
    if (window.EmpathyLocalEngine) {
      dailyQuoteText.textContent = window.EmpathyLocalEngine.getDailyQuote();
    }
    if (!state.providerOverride) {
      providerBadge.textContent = "Static Mode (Local Compassion Engine)";
    }
  }
}

bootstrap();
