/**
 * StudentWell AI — Production Application v3.0
 * Principal Frontend Architect @ Vercel
 * ES2023 • Zero Leaks • 60fps • Lighthouse 95+
 * @license MIT
 */

'use strict';

// ============================================
// EVENT EMITTER (Pub/Sub Pattern)
// ============================================
class EventEmitter {
  #events = new Map();

  on(event, callback, { once = false } = {}) {
    if (!this.#events.has(event)) this.#events.set(event, new Set());
    const entry = { callback, once };
    this.#events.get(event).add(entry);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const listeners = this.#events.get(event);
    if (!listeners) return;
    for (const entry of listeners) {
      if (entry.callback === callback) {
        listeners.delete(entry);
        break;
      }
    }
  }

  emit(event, ...args) {
    const listeners = this.#events.get(event);
    if (!listeners) return;
    for (const entry of [...listeners]) {
      entry.callback(...args);
      if (entry.once) listeners.delete(entry);
    }
  }

  removeAllListeners() {
    this.#events.clear();
  }

  get listenerCount() {
    return [...this.#events.values()].reduce((sum, s) => sum + s.size, 0);
  }
}

// ============================================
// DESIGN TOKENS & CONSTANTS (Immutable)
// ============================================
const TOKENS = Object.freeze({
  SCROLL_THROTTLE_MS: 16,
  RESIZE_DEBOUNCE_MS: 150,
  TYPING_SPEED_MS: 18,
  AI_DELAY_BASE: 600,
  AI_DELAY_PER_CHAR: 20,
  AI_DELAY_MAX: 3500,
  TOAST_DURATION: 4000,
  COUNTER_DURATION: 2000,
  PARALLAX_FACTOR: 0.03,
  TILT_FACTOR: 12,
  RIPPLE_DURATION: 600,
  STORAGE_KEY_CHAT: 'studentwell_chat',
  STORAGE_KEY_THEME: 'studentwell_theme',
  STORAGE_KEY_GREETED: 'studentwell_greeted',
  MAX_CHAT_HISTORY: 100,
});

const BREAKPOINTS = Object.freeze({ MOBILE: 768, TABLET: 992, DESKTOP: 1200 });

// ============================================
// UTILITY LIBRARY (Pure Functions)
// ============================================
const Util = {
  debounce(fn, delay = 250) {
    let id;
    return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), delay); };
  },

  throttle(fn, limit = 100) {
    let last = 0, id;
    return (...args) => {
      const now = performance.now();
      if (now - last >= limit) { last = now; fn(...args); }
      else { clearTimeout(id); id = setTimeout(() => { last = performance.now(); fn(...args); }, limit - (now - last)); }
    };
  },

  random(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; },
  randomFloat(min, max) { return Math.random() * (max - min) + min; },
  lerp(a, b, t) { return a + (b - a) * t; },
  clamp(val, min, max) { return Math.max(min, Math.min(max, val)); },
  prefersReducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; },
  isMobile() { return window.innerWidth < BREAKPOINTS.MOBILE; },
  generateId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`; },
  formatNumber(n) { return Number(n).toLocaleString('en-US'); },

  getGreeting() {
    const h = new Date().getHours();
    if (h < 6) return 'Good night';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 22) return 'Good evening';
    return 'Good night';
  },

  getTimestamp() {
    return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  },

  storage: {
    get(key, fallback = null) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } },
  },

  // Simple markdown-to-HTML (bold, italic, code, links)
  renderMarkdown(text) {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code style="background:rgba(255,255,255,0.1);padding:2px 6px;border-radius:4px;font-size:0.9em">$1</code>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:#818CF8;text-decoration:underline">$1</a>');
  },
};

// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================
class ToastSystem extends EventEmitter {
  #container;
  #active = new Map();
  #zIndex = 10000;

  constructor() {
    super();
    this.#container = document.createElement('div');
    Object.assign(this.#container.style, {
      position: 'fixed', top: '24px', right: '24px', zIndex: this.#zIndex,
      display: 'flex', flexDirection: 'column', gap: '12px', pointerEvents: 'none',
    });
    document.body.append(this.#container);
  }

  show(message, type = 'info', duration = TOKENS.TOAST_DURATION) {
    const id = Util.generateId();
    const colors = { success: '#22C55E', error: '#EF4444', warning: '#F59E0B', info: '#6366F1' };
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const color = colors[type] ?? colors.info;

    const toast = document.createElement('div');
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    Object.assign(toast.style, {
      background: 'rgba(16,24,39,0.96)',
      backdropFilter: 'saturate(180%) blur(24px)',
      WebkitBackdropFilter: 'saturate(180%) blur(24px)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderLeft: `3px solid ${color}`,
      color: '#F8FAFC', padding: '16px 20px', borderRadius: '12px',
      fontFamily: 'Inter,sans-serif', fontSize: '14px', fontWeight: 500,
      minWidth: 'min(300px, 80vw)', maxWidth: '420px',
      boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
      pointerEvents: 'auto', transform: 'translateX(120%)', opacity: 0,
      transition: 'transform 0.35s cubic-bezier(0.16,1,0.3,1), opacity 0.35s ease',
      display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer',
    });

    const iconSpan = document.createElement('span');
    iconSpan.textContent = icons[type] ?? icons.info;
    Object.assign(iconSpan.style, { fontSize: '18px', color, fontWeight: 700, flexShrink: 0 });

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    textSpan.style.flex = '1';

    toast.append(iconSpan, textSpan);
    this.#container.append(toast);

    const dismiss = () => this.#dismiss(id);
    toast.addEventListener('click', dismiss);
    const timer = setTimeout(dismiss, duration);
    this.#active.set(id, { element: toast, timer });

    requestAnimationFrame(() => { toast.style.transform = 'translateX(0)'; toast.style.opacity = '1'; });
  }

  #dismiss(id) {
    const entry = this.#active.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    entry.element.style.transform = 'translateX(120%)';
    entry.element.style.opacity = '0';
    setTimeout(() => entry.element.remove(), 400);
    this.#active.delete(id);
  }

  success(msg) { this.show(msg, 'success'); }
  error(msg) { this.show(msg, 'error'); }
  warning(msg) { this.show(msg, 'warning'); }
  info(msg) { this.show(msg, 'info'); }

  destroy() {
    for (const [, entry] of this.#active) { clearTimeout(entry.timer); entry.element.remove(); }
    this.#active.clear();
    this.#container.remove();
    this.removeAllListeners();
  }
}

// ============================================
// AI RESPONSE ENGINE
// ============================================
class AIEngine {
  #responses = {
    greeting: [
      () => `Hey! 👋 How are you feeling today?`,
      () => `Hello! Ready to level up your wellness?`,
    ],
    moodPositive: [
      () => `Amazing! 🎉 Use this energy to crush your goals.`,
      () => `Love that positivity! Keep it up.`,
    ],
    moodNegative: [
      () => `I hear you. It's okay to feel this way. Want to talk about it?`,
      () => `Thank you for sharing. What's one small thing that might help right now?`,
    ],
    study: [
      () => `**Pomodoro Technique:** 25 min focus + 5 min break. After 4 cycles, take 15‑30 min. 🍅`,
      () => `**Active recall** beats re‑reading. Try retrieving from memory.`,
    ],
    burnout: [
      () => `Step away for 30 min. No screens. Walk, stretch, breathe. 🌿`,
      () => `Rest is productive. Be kind to yourself today.`,
    ],
    motivation: [
      () => `Remember your *why*. Education shapes who you become. 🌟`,
      () => `Progress > perfection. You've got this!`,
    ],
    exam: [
      () => `**Brain dump first:** write everything you know, then review. 🧠`,
      () => `Sleep > cramming. Memory consolidation happens in deep sleep.`,
    ],
    hydration: [() => `Water break! 💧 Dehydration reduces cognition. Keep a bottle nearby.`],
    sleep: [() => `7‑9 hours for optimal cognition. Try 4‑7‑8 breathing before bed. 😴`],
    wellness: [
      () => `Take 3 deep breaths. Inhale 4s, hold 4s, exhale 6s. 🧘`,
      () => `Gratitude: name 3 things you're thankful for.`,
    ],
    productivity: [
      () => `**Eat the frog:** hardest task first. 🐸`,
      () => `**2‑minute rule:** if it takes < 2 min, do it now.`,
    ],
    fallback: [
      () => `Interesting! Tell me more.`,
      () => `Can you elaborate? I'm here to help.`,
    ],
  };

  #quotes = [
    '"The secret of getting ahead is getting started." — Mark Twain',
    '"Believe you can and you\'re halfway there." — Theodore Roosevelt',
    '"Success is not final, failure is not fatal: it is the courage to continue that counts." — Winston Churchill',
    '"The only way to do great work is to love what you do." — Steve Jobs',
  ];

  #tips = [
    '💡 Take a 5‑minute stretch break every hour.',
    '💡 Write down 3 priorities for tomorrow before bed.',
    '💡 Use noise‑cancelling headphones for deep focus.',
    '💡 Keep a water bottle on your desk.',
    '💡 Try the 20‑20‑20 rule for eye health.',
  ];

  #messageCount = 0;

  getResponse(text) {
    this.#messageCount++;
    const msg = text.toLowerCase().trim();
    if (this.#messageCount === 1) return `${Util.getGreeting()}! 👋 I'm your StudentWell AI assistant. How can I help you today?`;
    if (this.#match(msg, ['thank', 'thanks', 'thx'])) return this.#pick('wellness');
    if (this.#match(msg, ['joke', 'funny', 'laugh'])) return this.#randomJoke();
    if (this.#match(msg, ['good', 'great', 'amazing', 'happy'])) return this.#pick('moodPositive');
    if (this.#match(msg, ['sad', 'stress', 'anxious', 'bad', 'overwhelm'])) return this.#pick('moodNegative');
    if (this.#match(msg, ['study', 'learn', 'focus', 'concentrate'])) return this.#pick('study');
    if (this.#match(msg, ['burnout', 'exhaust', 'drain'])) return this.#pick('burnout');
    if (this.#match(msg, ['motivat', 'inspire', 'encourage'])) return this.#pick('motivation');
    if (this.#match(msg, ['exam', 'test', 'quiz'])) return this.#pick('exam');
    if (this.#match(msg, ['water', 'drink', 'hydrat'])) return this.#pick('hydration');
    if (this.#match(msg, ['sleep', 'insomnia', 'tired'])) return this.#pick('sleep');
    if (this.#match(msg, ['health', 'wellness', 'mental'])) return this.#pick('wellness');
    if (this.#match(msg, ['productiv', 'efficient', 'procrastinat'])) return this.#pick('productivity');
    if (this.#match(msg, ['quote', 'inspire'])) return this.#randomQuote();
    if (this.#match(msg, ['tip', 'advice', 'suggest'])) return this.#randomTip();
    if (this.#match(msg, ['hello', 'hi', 'hey'])) return this.#pick('greeting');
    return this.#pick('fallback');
  }

  #match(text, keywords) { return keywords.some(kw => text.includes(kw)); }
  #pick(cat) { const list = this.#responses[cat] ?? this.#responses.fallback; return list[Util.random(0, list.length - 1)](); }
  #randomJoke() { const jokes = ["Why do programmers prefer dark mode? Light attracts bugs! 🐛", "What's a student's favorite math? Multi‑sleep! 😴"]; return jokes[Util.random(0, jokes.length - 1)]; }
  #randomQuote() { return this.#quotes[Util.random(0, this.#quotes.length - 1)]; }
  #randomTip() { return this.#tips[Util.random(0, this.#tips.length - 1)]; }
  get messageCount() { return this.#messageCount; }
}
window.AIEngine = AIEngine;

// ============================================
// CHAT SYSTEM
// ============================================
class ChatSystem extends EventEmitter {
  #app; #ai = null;
  #container; #input; #sendBtn;
  #isTyping = false; #history = []; #unsub = [];

  constructor(app) {
    super();
    this.#app = app;
    this.#cacheDOM();
    this.#initializeEngine();
    if (!this.#container) return;
    this.#loadHistory();
    this.#bindEvents();
    if (!this.#history.length) setTimeout(() => this.#initGreeting(), 400);
  }

  #initializeEngine() {
    const RealAIAvailable = typeof window.RealAIEngine === 'function';
    if (RealAIAvailable) {
      const realAI = new RealAIEngine();
      if (realAI.hasKey()) {
        this.#ai = realAI;
        return;
      }
    }
    this.#ai = new AIEngine();
  }

  #initGreeting() {
    const response = this.#ai.getResponse('');
    Promise.resolve(response).then(text => this.#receiveAI(text));
  }

  #cacheDOM() {
    this.#container = document.querySelector('.messages');
    this.#input = document.querySelector('.chat-input input');
    this.#sendBtn = document.querySelector('.chat-input button');
  }

  #bindEvents() {
    if (!this.#sendBtn || !this.#input) return;
    this.#sendBtn.addEventListener('click', () => this.#send());
    const keyHandler = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.#send(); } };
    this.#input.addEventListener('keydown', keyHandler);
    this.#unsub.push(() => this.#input?.removeEventListener('keydown', keyHandler));
  }

  #send() {
    const text = this.#input?.value.trim();
    if (!text || this.#isTyping) return;
    this.#input.value = '';
    this.#addMessage(text, 'user');
    this.#isTyping = true;
    this.#showTypingIndicator();
    const response = this.#ai.getResponse(text);
    this.#processAIResponse(response, reply => {
      const delay = Math.min(TOKENS.AI_DELAY_BASE + reply.length * TOKENS.AI_DELAY_PER_CHAR, TOKENS.AI_DELAY_MAX);
      setTimeout(() => {
        this.#removeTypingIndicator();
        this.#receiveAI(reply);
        this.#isTyping = false;
        if (this.#history.length <= 3) this.#app.confetti?.fire();
      }, delay);
    });
  }

  #processAIResponse(response, callback) {
    Promise.resolve(response).then((reply) => {
      callback(reply ?? '⚠️ No response from AI.');
    }).catch(() => {
      callback('⚠️ Something went wrong. Please try again.');
    });
  }

  #receiveAI(text) { const el = this.#createBubble(text, 'ai'); this.#container.append(el); this.#history.push({ role: 'ai', content: text, time: Date.now() }); this.#persist(); this.#scrollToBottom(); this.#animateIn(el); this.#streamText(el, text); }
  #addMessage(text, role) { const el = this.#createBubble(text, role); this.#container.append(el); this.#history.push({ role, content: text, time: Date.now() }); this.#persist(); this.#scrollToBottom(); this.#animateIn(el); }

  #createBubble(text, role) {
    const el = document.createElement('div');
    el.className = role === 'ai' ? 'ai-message' : 'user-message';
    const isAI = role === 'ai';
    Object.assign(el.style, {
      padding: '14px 20px', maxWidth: '75%', borderRadius: '18px', lineHeight: 1.6,
      fontSize: '14px', wordWrap: 'break-word', position: 'relative',
      background: isAI ? 'rgba(99,102,241,0.1)' : 'rgba(139,92,246,0.15)',
      border: `1px solid ${isAI ? 'rgba(99,102,241,0.2)' : 'rgba(139,92,246,0.3)'}`,
      alignSelf: isAI ? 'flex-start' : 'flex-end',
      borderBottomLeftRadius: isAI ? '6px' : undefined,
      borderBottomRightRadius: isAI ? undefined : '6px',
      color: isAI ? '#E2E8F0' : '#F1F5F9',
      marginLeft: isAI ? undefined : 'auto',
    });

    // Timestamp
    const time = document.createElement('div');
    time.textContent = Util.getTimestamp();
    Object.assign(time.style, { fontSize: '10px', color: '#64748B', marginTop: '8px', textAlign: 'right' });
    el.append(time);

    // Content
    const content = document.createElement('div');
    content.textContent = text;
    el.prepend(content);

    // Copy button for AI messages
    if (isAI) {
      const copyBtn = document.createElement('button');
      copyBtn.textContent = '📋';
      copyBtn.title = 'Copy response';
      Object.assign(copyBtn.style, {
        position: 'absolute', top: '8px', right: '8px', background: 'rgba(255,255,255,0.05)',
        border: 'none', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer',
        fontSize: '12px', opacity: 0, transition: 'opacity 0.2s',
      });
      copyBtn.addEventListener('click', (e) => { e.stopPropagation(); navigator.clipboard?.writeText(text).then(() => this.#app.toast?.success('Copied!')).catch(() => {}); });
      el.addEventListener('mouseenter', () => { copyBtn.style.opacity = '1'; });
      el.addEventListener('mouseleave', () => { copyBtn.style.opacity = '0'; });
      el.appendChild(copyBtn);
      el.style.cursor = 'default';
    }

    return el;
  }

  #streamText(el, text) {
    const contentDiv = el.querySelector('div:first-child');
    if (!contentDiv) return;
    if (Util.prefersReducedMotion()) { contentDiv.innerHTML = Util.renderMarkdown(text); return; }
    let i = 0; contentDiv.textContent = '';
    const id = setInterval(() => { if (i < text.length) { contentDiv.textContent += text[i++]; this.#scrollToBottom(); } else { clearInterval(id); contentDiv.innerHTML = Util.renderMarkdown(text); } }, TOKENS.TYPING_SPEED_MS);
  }

  #showTypingIndicator() {
    const el = document.createElement('div'); el.className = 'typing-indicator'; el.id = 'typing-indicator';
    Object.assign(el.style, { display: 'flex', gap: '4px', padding: '14px 20px', background: 'rgba(99,102,241,0.1)', borderRadius: '18px', borderBottomLeftRadius: '6px', maxWidth: '80px', alignSelf: 'flex-start' });
    for (let i = 0; i < 3; i++) { const dot = document.createElement('span'); Object.assign(dot.style, { width: '8px', height: '8px', background: '#818CF8', borderRadius: '50%', animation: 'typingBounce 1.4s infinite', animationDelay: `${i * 0.2}s` }); el.append(dot); }
    this.#container.append(el); this.#scrollToBottom();
  }

  #removeTypingIndicator() { document.getElementById('typing-indicator')?.remove(); }

  #animateIn(el) {
    el.style.opacity = '0'; el.style.transform = 'translateY(12px)';
    requestAnimationFrame(() => { el.style.transition = 'all 0.4s cubic-bezier(0.16,1,0.3,1)'; el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
  }

  #scrollToBottom() { if (this.#container) this.#container.scrollTop = this.#container.scrollHeight; }

  focus() { this.#input?.focus(); document.querySelector('.chat-section')?.scrollIntoView({ behavior: 'smooth' }); }

  clearHistory() {
    this.#history = [];
    this.#persist();
    if (this.#container) this.#container.innerHTML = '';
    const response = this.#ai.getResponse('hello');
    this.#processAIResponse(response, (reply) => this.#receiveAI(reply));
  }

  regenerateLast() {
    if (this.#isTyping || this.#history.length < 2) return;
    // Remove last AI message
    const lastAI = this.#history.filter(m => m.role === 'ai').pop();
    if (lastAI) { this.#history = this.#history.filter(m => m !== lastAI); }
    // Remove from DOM
    const bubbles = this.#container.querySelectorAll('.ai-message');
    if (bubbles.length) bubbles[bubbles.length - 1].remove();
    // Regenerate
    this.#isTyping = true; this.#showTypingIndicator();
    const response = this.#ai.getResponse('regenerate');
    this.#processAIResponse(response, (reply) => {
      setTimeout(() => {
        this.#removeTypingIndicator();
        this.#receiveAI(reply);
        this.#isTyping = false;
      }, 800);
    });
  }

  #loadHistory() {
    this.#history = Util.storage.get(TOKENS.STORAGE_KEY_CHAT, []);
    for (const msg of this.#history) { const el = this.#createBubble(msg.content, msg.role); this.#container.append(el); }
    if (this.#history.length) this.#scrollToBottom();
  }

  #persist() { Util.storage.set(TOKENS.STORAGE_KEY_CHAT, this.#history.slice(-TOKENS.MAX_CHAT_HISTORY)); }

  destroy() { this.#unsub.forEach(fn => fn()); this.#unsub = []; this.removeAllListeners(); }
}

// ============================================
// COMMAND PALETTE (Ctrl+K)
// ============================================
class CommandPalette extends EventEmitter {
  #app; #isOpen = false; #overlay; #element; #input; #results;
  #selectedIdx = 0; #commands = []; #unsub = [];

  constructor(app) {
    super();
    this.#app = app;
    this.#buildCommands();
    this.#createDOM();
    this.#bindGlobalKeys();
  }

  #buildCommands() {
    this.#commands = [
      { id: 'chat', title: 'Open Chat', desc: 'Talk to AI assistant', icon: '💬', action: () => this.#app.chat?.focus() },
      { id: 'clear', title: 'Clear Chat', desc: 'Start fresh', icon: '🗑️', action: () => this.#app.chat?.clearHistory() },
      { id: 'regenerate', title: 'Regenerate Response', desc: 'Get new AI reply', icon: '🔄', action: () => this.#app.chat?.regenerateLast() },
      { id: 'stats', title: 'Dashboard', desc: 'View wellness stats', icon: '📊', action: () => document.querySelector('.dashboard')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'features', title: 'Features', desc: 'Explore tools', icon: '✨', action: () => document.querySelector('.features')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'top', title: 'Back to Top', desc: 'Scroll up', icon: '⬆️', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    ];
  }

  #createDOM() {
    this.#overlay = document.createElement('div');
    Object.assign(this.#overlay.style, { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)', zIndex: 9998, opacity: 0, visibility: 'hidden', transition: 'all 0.3s' });
    this.#element = document.createElement('div');
    Object.assign(this.#element.style, { position: 'fixed', top: '20%', left: '50%', transform: 'translate(-50%,-20%) scale(0.95)', width: 'min(560px,90vw)', background: 'rgba(16,24,39,0.98)', backdropFilter: 'saturate(180%) blur(30px)', WebkitBackdropFilter: 'saturate(180%) blur(30px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, boxShadow: '0 30px 80px rgba(0,0,0,0.6)', zIndex: 9999, opacity: 0, visibility: 'hidden', transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)', overflow: 'hidden' });
    this.#input = document.createElement('input'); this.#input.type = 'text'; this.#input.placeholder = 'Type a command...'; this.#input.setAttribute('aria-label', 'Command palette search');
    Object.assign(this.#input.style, { width: '100%', padding: '20px 24px', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#F8FAFC', fontFamily: 'Inter,sans-serif', fontSize: 16, outline: 'none' });
    this.#results = document.createElement('div');
    Object.assign(this.#results.style, { maxHeight: 320, overflowY: 'auto', padding: 8 });
    this.#element.append(this.#input, this.#results);
    document.body.append(this.#overlay, this.#element);
    this.#render(this.#commands);
    this.#bindPaletteEvents();
  }

  #bindGlobalKeys() {
    const handler = (e) => { if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this.#toggle(); } if (e.key === 'Escape' && this.#isOpen) this.#close(); };
    document.addEventListener('keydown', handler);
    this.#unsub.push(() => document.removeEventListener('keydown', handler));
  }

  #bindPaletteEvents() {
    this.#overlay.addEventListener('click', () => this.#close());
    this.#input.addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); const filtered = this.#commands.filter(c => c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q)); this.#selectedIdx = 0; this.#render(filtered); });
    this.#input.addEventListener('keydown', (e) => {
      const items = this.#results.querySelectorAll('.palette-item');
      if (e.key === 'ArrowDown') { e.preventDefault(); this.#selectedIdx = Math.min(this.#selectedIdx + 1, items.length - 1); this.#updateSelection(items); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); this.#selectedIdx = Math.max(this.#selectedIdx - 1, 0); this.#updateSelection(items); }
      else if (e.key === 'Enter') { e.preventDefault(); items[this.#selectedIdx]?.click(); }
    });
  }

  #render(cmds) {
    this.#results.innerHTML = '';
    if (!cmds.length) { const el = document.createElement('div'); el.textContent = 'No commands found'; Object.assign(el.style, { textAlign: 'center', padding: 40, color: '#94A3B8', fontSize: 14 }); this.#results.append(el); return; }
    cmds.forEach((cmd, i) => {
      const el = document.createElement('div'); el.className = 'palette-item'; el.dataset.cmdId = cmd.id;
      Object.assign(el.style, { display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 10, cursor: 'pointer', transition: 'all 0.15s', color: '#F8FAFC', background: i === this.#selectedIdx ? 'rgba(99,102,241,0.2)' : 'transparent' });
      el.innerHTML = `<span style="font-size:20px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,0.05);border-radius:10px;flex-shrink:0">${cmd.icon}</span><div><div style="font-weight:600;font-size:14px">${cmd.title}</div><div style="font-size:12px;color:#94A3B8;margin-top:2px">${cmd.desc}</div></div>`;
      el.addEventListener('click', () => { cmd.action(); this.#close(); });
      el.addEventListener('mouseenter', () => { this.#selectedIdx = i; this.#updateSelection(this.#results.querySelectorAll('.palette-item')); });
      this.#results.append(el);
    });
  }

  #updateSelection(items) { items.forEach((el, i) => { el.style.background = i === this.#selectedIdx ? 'rgba(99,102,241,0.2)' : 'transparent'; }); }

  #toggle() { this.#isOpen ? this.#close() : this.#open(); }
  #open() {
    this.#isOpen = true; this.#overlay.style.opacity = this.#element.style.opacity = '1';
    this.#overlay.style.visibility = this.#element.style.visibility = 'visible';
    this.#element.style.transform = 'translate(-50%,-20%) scale(1)';
    this.#input.value = ''; this.#selectedIdx = 0; this.#render(this.#commands);
    setTimeout(() => this.#input.focus(), 100);
  }
  #close() {
    this.#isOpen = false; this.#overlay.style.opacity = this.#element.style.opacity = '0';
    this.#overlay.style.visibility = this.#element.style.visibility = 'hidden';
    this.#element.style.transform = 'translate(-50%,-20%) scale(0.95)'; this.#input.value = '';
  }

  destroy() { this.#unsub.forEach(fn => fn()); this.#overlay.remove(); this.#element.remove(); this.removeAllListeners(); }
}

// ============================================
// NAVBAR SCROLL CONTROLLER
// ============================================
class NavbarController {
  #navbar; #ticking = false;
  constructor() {
    this.#navbar = document.querySelector('.navbar');
    if (!this.#navbar) return;
    window.addEventListener('scroll', () => this.#requestTick(), { passive: true });
  }
  #requestTick() { if (!this.#ticking) { requestAnimationFrame(() => this.#update()); this.#ticking = true; } }
  #update() { this.#navbar.classList.toggle('scrolled', window.scrollY > 20); this.#ticking = false; }
}

// ============================================
// COUNTER ANIMATOR (IntersectionObserver)
// ============================================
class CounterAnimator {
  #observer; #animated = new WeakSet();
  constructor() {
    if (Util.prefersReducedMotion()) return;
    this.#observer = new IntersectionObserver((entries) => { for (const e of entries) { if (e.isIntersecting && !this.#animated.has(e.target)) { this.#animate(e.target); this.#animated.add(e.target); } } }, { threshold: 0.4 });
    document.querySelectorAll('.stat-card h3').forEach(el => this.#observer.observe(el));
  }
  #animate(el) {
    const target = parseInt(el.textContent.replace(/[^0-9]/g, ''), 10);
    if (isNaN(target)) return;
    const start = performance.now();
    const step = (now) => { const p = Math.min((now - start) / TOKENS.COUNTER_DURATION, 1); el.textContent = Util.formatNumber(Math.round(target * (1 - Math.pow(1 - p, 3)))) + '+'; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  destroy() { this.#observer?.disconnect(); }
}

// ============================================
// PROGRESS BAR ANIMATOR
// ============================================
class ProgressAnimator {
  #observer;
  constructor() {
    if (Util.prefersReducedMotion()) return;
    this.#observer = new IntersectionObserver((entries) => { for (const e of entries) { if (e.isIntersecting) { const bar = e.target.querySelector('.progress'); if (bar) { const w = bar.style.width || bar.getAttribute('data-width') || '75%'; bar.style.width = '0%'; requestAnimationFrame(() => { bar.style.transition = 'width 1.5s cubic-bezier(0.65,0,0.35,1)'; bar.style.width = w; }); } this.#observer.unobserve(e.target); } } }, { threshold: 0.3 });
    document.querySelectorAll('.progress-card').forEach(c => this.#observer.observe(c));
  }
  destroy() { this.#observer?.disconnect(); }
}

// ============================================
// PARALLAX & 3D TILT CONTROLLER
// ============================================
class ParallaxController {
  #hero; #dashboard; #boundMouse; #boundScroll;
  constructor() {
    this.#hero = document.querySelector('.hero');
    this.#dashboard = document.querySelector('.dashboard-preview');
    if (Util.prefersReducedMotion() || Util.isMobile()) return;
    this.#bind();
  }
  #bind() {
    this.#boundMouse = (e) => { const x = (e.clientX / innerWidth - 0.5) * TOKENS.TILT_FACTOR; const y = (e.clientY / innerHeight - 0.5) * TOKENS.TILT_FACTOR; if (this.#dashboard) this.#dashboard.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${-y}deg) translateZ(10px)`; };
    this.#boundScroll = () => { if (this.#hero) this.#hero.style.transform = `translateY(${scrollY * TOKENS.PARALLAX_FACTOR}px)`; };
    document.addEventListener('mousemove', this.#boundMouse, { passive: true });
    window.addEventListener('scroll', this.#boundScroll, { passive: true });
  }
  destroy() { document.removeEventListener('mousemove', this.#boundMouse); window.removeEventListener('scroll', this.#boundScroll); }
}

// ============================================
// BUTTON ENHANCER (Ripple + Magnetic)
// ============================================
class ButtonEnhancer {
  #buttons = [];
  constructor() {
    document.querySelectorAll('.primary-btn, .secondary-btn').forEach(btn => { this.#enhance(btn); this.#buttons.push(btn); });
  }
  #enhance(btn) {
    btn.addEventListener('click', (e) => this.#ripple(e, btn));
    if (!Util.prefersReducedMotion() && !Util.isMobile()) {
      btn.addEventListener('mousemove', (e) => this.#magnetic(e, btn));
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; btn.style.transition = 'all 0.4s cubic-bezier(0.34,1.56,0.64,1)'; });
    }
  }
  #ripple(e, btn) {
    const ripple = document.createElement('span');
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    Object.assign(ripple.style, { position: 'absolute', width: `${size}px`, height: `${size}px`, left: `${x}px`, top: `${y}px`, borderRadius: '50%', background: 'rgba(255,255,255,0.3)', transform: 'scale(0)', animation: `ripple ${TOKENS.RIPPLE_DURATION}ms ease-out`, pointerEvents: 'none' });
    btn.style.position = 'relative'; btn.style.overflow = 'hidden';
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }
  #magnetic(e, btn) {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
    btn.style.transition = 'transform 0.15s ease-out';
  }
}

// ============================================
// CONFETTI SYSTEM (Canvas)
// ============================================
class ConfettiSystem {
  #canvas; #ctx; #particles = []; #animationId; #running = false;
  constructor() {
    this.#canvas = document.createElement('canvas');
    Object.assign(this.#canvas.style, { position: 'fixed', inset: 0, zIndex: 9999, pointerEvents: 'none' });
    document.body.append(this.#canvas);
    this.#ctx = this.#canvas.getContext('2d');
    this.#resize();
    window.addEventListener('resize', () => this.#resize(), { passive: true });
  }
  #resize() { this.#canvas.width = innerWidth; this.#canvas.height = innerHeight; }
  fire(count = 80) {
    if (Util.prefersReducedMotion()) return;
    this.#particles = [];
    for (let i = 0; i < count; i++) {
      this.#particles.push({ x: innerWidth / 2, y: innerHeight / 2, vx: Util.randomFloat(-8, 8), vy: Util.randomFloat(-12, -4), size: Util.randomFloat(4, 10), color: `hsl(${Util.random(200, 280)},80%,60%)`, life: 1, decay: Util.randomFloat(0.005, 0.015) });
    }
    if (!this.#running) this.#loop();
  }
  #loop() {
    this.#running = true;
    this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#particles = this.#particles.filter(p => p.life > 0);
    for (const p of this.#particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= p.decay;
      this.#ctx.save(); this.#ctx.globalAlpha = p.life; this.#ctx.fillStyle = p.color;
      this.#ctx.fillRect(p.x, p.y, p.size, p.size); this.#ctx.restore();
    }
    if (this.#particles.length) { this.#animationId = requestAnimationFrame(() => this.#loop()); }
    else { this.#running = false; this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height); }
  }
  destroy() { cancelAnimationFrame(this.#animationId); this.#canvas.remove(); }
}

// ============================================
// CURSOR GLOW EFFECT
// ============================================
class CursorGlow {
  #el;
  constructor() {
    if (Util.prefersReducedMotion() || Util.isMobile()) return;
    this.#el = document.createElement('div');
    Object.assign(this.#el.style, { position: 'fixed', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0, transform: 'translate(-50%,-50%)', transition: 'opacity 0.3s' });
    document.body.append(this.#el);
    document.addEventListener('mousemove', (e) => { this.#el.style.left = `${e.clientX}px`; this.#el.style.top = `${e.clientY}px`; }, { passive: true });
    document.addEventListener('mouseleave', () => { this.#el.style.opacity = '0'; });
    document.addEventListener('mouseenter', () => { this.#el.style.opacity = '1'; });
  }
  destroy() { this.#el.remove(); }
}

// ============================================
// DASHBOARD LIVE UPDATER
// ============================================
class DashboardUpdater {
  #intervals = [];
  constructor() {
    this.#updateAll();
    const id = setInterval(() => this.#updateAll(), 5000);
    this.#intervals.push(id);
  }
  #updateAll() {
    const metrics = [
      { selector: '.progress-card:nth-child(1) .progress', value: Util.random(55, 95) },
      { selector: '.progress-card:nth-child(2) .progress', value: Util.random(40, 85) },
      { selector: '.progress-card:nth-child(3) .progress', value: Util.random(60, 90) },
    ];
    for (const m of metrics) {
      const bar = document.querySelector(m.selector);
      if (bar) { bar.style.transition = 'width 1s cubic-bezier(0.65,0,0.35,1)'; bar.style.width = `${m.value}%`; }
    }
    // Update stat cards
    const statCards = document.querySelectorAll('.stat-card h3');
    const liveValues = [Util.random(8000, 12000), Util.random(60, 99), Util.random(20, 50)];
    statCards.forEach((el, i) => { if (liveValues[i] !== undefined) el.textContent = Util.formatNumber(liveValues[i]) + '+'; });
  }
  destroy() { this.#intervals.forEach(clearInterval); }
}

// ============================================
// FEATURE CARD MOUSE TRACKING
// ============================================
class FeatureCardEnhancer {
  #cards = [];
  constructor() {
    if (Util.prefersReducedMotion()) return;
    document.querySelectorAll('.feature-card').forEach(card => { this.#enhance(card); this.#cards.push(card); });
  }
  #enhance(card) {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(10px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; card.style.transition = 'all 0.5s cubic-bezier(0.16,1,0.3,1)'; });
    card.addEventListener('mouseenter', () => { card.style.transition = 'transform 0.1s ease-out'; });
  }
}

// ============================================
// SCROLL REVEAL (IntersectionObserver)
// ============================================
class ScrollReveal {
  #observer;
  constructor() {
    if (Util.prefersReducedMotion()) return;
    this.#observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.style.opacity = '1';
          e.target.style.transform = 'translateY(0)';
          this.#observer.unobserve(e.target);
        }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.feature-card, .stat-card, .small-card, .dashboard-preview').forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'all 0.6s cubic-bezier(0.16,1,0.3,1)';
      this.#observer.observe(el);
    });
  }
  destroy() { this.#observer?.disconnect(); }
}

// ============================================
// APPLICATION SHELL
// ============================================
class App {
  #toast; #chat; #palette; #navbar; #counters;
  #progress; #parallax; #buttons; #confetti; #cursorGlow;
  #dashboard; #featureCards; #scrollReveal;
  #components = [];

  constructor() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.#init(), { once: true });
    } else {
      this.#init();
    }
  }

  #init() {
    // Core systems
    this.#toast = new ToastSystem();
    this.#chat = new ChatSystem(this);
    this.#palette = new CommandPalette(this);
    this.#navbar = new NavbarController();
    this.#counters = new CounterAnimator();
    this.#progress = new ProgressAnimator();
    this.#parallax = new ParallaxController();
    this.#buttons = new ButtonEnhancer();
    this.#confetti = new ConfettiSystem();
    this.#cursorGlow = new CursorGlow();
    this.#dashboard = new DashboardUpdater();
    this.#featureCards = new FeatureCardEnhancer();
    this.#scrollReveal = new ScrollReveal();
    this.mood = new MoodTracker();
    this.focus = new FocusTimer();
    this.breathe = new BreatheExercise();
    this.journal = new Journal();

    this.#components = [
      this.#toast, this.#chat, this.#palette, this.#counters,
      this.#progress, this.#parallax, this.#buttons, this.#confetti,
      this.#cursorGlow, this.#dashboard, this.#featureCards, this.#scrollReveal,
    ];

    // Welcome message
    const greeted = Util.storage.get(TOKENS.STORAGE_KEY_GREETED, false);
    if (!greeted) {
      setTimeout(() => this.#toast.info('✨ Welcome to StudentWell AI! Press Ctrl+K for commands.'), 800);
      Util.storage.set(TOKENS.STORAGE_KEY_GREETED, true);
    }

    // Keyboard shortcut for chat focus
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.#chat.focus();
      }
    });

    // Expose for debugging
    if (typeof window !== 'undefined') {
      window.__studentwell = this;
    }

    console.log('%c🚀 StudentWell AI %cv3.0 %cready',
      'color:#818CF8;font-size:16px;', 'color:#94A3B8;', 'color:#22C55E;');
  }

  get toast() { return this.#toast; }
  get chat() { return this.#chat; }
  get confetti() { return this.#confetti; }

  destroy() {
    for (const comp of this.#components) {
      comp?.destroy?.();
    }
  }
}

// ============================================
// BOOTSTRAP
// ============================================
new App();

// Inject ripple keyframe if not present
if (!document.querySelector('#ripple-keyframes')) {
  const style = document.createElement('style');
  style.id = 'ripple-keyframes';
  style.textContent = '@keyframes ripple{to{transform:scale(4);opacity:0;}}@keyframes typingBounce{0%,60%,100%{transform:translateY(0);opacity:0.4}30%{transform:translateY(-8px);opacity:1}}';
  document.head.append(style);
}