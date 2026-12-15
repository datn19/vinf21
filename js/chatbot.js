import { answerQuestion } from './chatbot-engine.js';
import { api } from './api.js';

const STORAGE_KEY = 'vinf21-chatbot-history';
const GREET_SEEN_KEY = 'vinf21-chatbot-greet-seen';
const MAX_MESSAGES = 30;
const MAX_SEND_HISTORY = 8;
const MIN_THINK_MS = 450;

const COPY = {
  vi: {
    dialogLabel: 'Trợ lý AI VINf21',
    title: 'Trợ lý AI VINf21',
    status: 'Sẵn sàng · Hỗ trợ 24/7',
    backLabel: 'Quay lại 2 tùy chọn',
    clearLabel: 'Xóa cuộc trò chuyện',
    closeLabel: 'Đóng trợ lý AI',
    openLabel: 'Mở trợ lý AI VINf21',
    mascotGreet: 'Xin chào! Cần mình hỗ trợ chọn xe?',
    welcomeTitle: 'Xin chào! Mình có thể giúp gì cho bạn?',
    welcomeSubtitle: 'Chọn một trong hai tính năng bên dưới để bắt đầu:',
    opt1Title: '1. Dẫn đến trang khuyến nghị',
    opt1Desc: 'Mở Trợ lý chọn xe theo ngân sách, quãng đường & nhu cầu',
    opt2Title: '2. Trò chuyện cùng Trợ lý AI',
    opt2Desc: 'Hỏi giá, màu sắc, so sánh, trạm sạc gần nhất, lăn bánh & trả góp...',
    placeholder: 'Hỏi về xe, màu sắc, trạm sạc, trả góp...',
    sendLabel: 'Gửi câu hỏi',
    thinking: 'Đang suy nghĩ và tra cứu dữ liệu…',
    greetingMsg:
      'Xin chào! Bạn có thể hỏi về **giá & màu xe, so sánh, tìm trạm sạc/showroom gần nhất, tính lăn bánh – trả góp** hoặc **gợi ý chọn xe** trên VINf21.',
    badgeGemini: 'Gemini AI',
    badgeFallback: 'Chế độ dự phòng (Local)',
    fallbackNoteRate: 'Gemini tạm quá tải hạn mức — đang trả lời bằng bộ dữ liệu dự phòng.',
    fallbackNoteTimeout: 'Phản hồi Gemini chậm hơn dự kiến — đang trả lời bằng bộ dữ liệu dự phòng.',
    fallbackNoteOffline: 'Không kết nối được máy chủ Gemini — đang trả lời bằng bộ dữ liệu dự phòng.',
    suggestions: [
      'VF 5 có bao nhiêu màu?',
      '500 triệu nên mua xe gì?',
      'Gần KTX khu A ĐHQG HCM có trạm sạc nào không?',
    ],
  },
  en: {
    dialogLabel: 'VINf21 AI Assistant',
    title: 'VINf21 AI Assistant',
    status: 'Online · 24/7 Support',
    backLabel: 'Back to options',
    clearLabel: 'Clear conversation',
    closeLabel: 'Close AI assistant',
    openLabel: 'Open VINf21 AI assistant',
    mascotGreet: 'Hi! Need help picking a VinFast?',
    welcomeTitle: 'Hello! How can I help you today?',
    welcomeSubtitle: 'Choose one of the two options below to get started:',
    opt1Title: '1. Open Vehicle Advisor',
    opt1Desc: 'Find the best match by budget, daily range & driving needs',
    opt2Title: '2. Ask the AI Assistant',
    opt2Desc: 'Prices, colors, comparisons, nearest chargers, on-road & loan costs...',
    placeholder: 'Ask about models, colors, chargers, financing...',
    sendLabel: 'Send message',
    thinking: 'Thinking & checking live data…',
    greetingMsg:
      'Hello! Ask me about **vehicle prices & colors, comparisons, nearest charging stations/showrooms, on-road & loan estimates**, or **recommendations** on VINf21.',
    badgeGemini: 'Gemini AI',
    badgeFallback: 'Fallback Mode (Local)',
    fallbackNoteRate: 'Gemini quota limit reached — answering with local fallback.',
    fallbackNoteTimeout: 'Gemini timed out — answering with local fallback.',
    fallbackNoteOffline: 'Gemini server unavailable — answering with local fallback.',
    suggestions: [
      'How many colors does VF 5 have?',
      'Best EV under 500 million VND?',
      'Charging stations near Ben Thanh Market',
    ],
  },
  fr: {
    dialogLabel: 'Assistant IA VINf21',
    title: 'Assistant IA VINf21',
    status: 'En ligne · Assistance 24/7',
    backLabel: 'Retour aux options',
    clearLabel: 'Effacer la conversation',
    closeLabel: 'Fermer l’assistant IA',
    openLabel: 'Ouvrir l’assistant IA VINf21',
    mascotGreet: 'Bonjour ! Besoin d’aide pour choisir ?',
    welcomeTitle: 'Bonjour ! Comment puis-je vous aider ?',
    welcomeSubtitle: 'Choisissez une option ci-dessous pour commencer :',
    opt1Title: '1. Ouvrir le conseiller véhicule',
    opt1Desc: 'Trouvez le modèle idéal selon votre budget et vos trajets',
    opt2Title: '2. Poser une question à l’IA',
    opt2Desc: 'Prix, couleurs, comparaisons, bornes proches, financement...',
    placeholder: 'Posez une question sur les véhicules, bornes...',
    sendLabel: 'Envoyer',
    thinking: 'Réflexion et recherche en cours…',
    greetingMsg:
      'Bonjour ! Demandez-moi les **prix, couleurs, comparaisons, bornes/showrooms les plus proches** ou une **estimation de coût** sur VINf21.',
    badgeGemini: 'Gemini IA',
    badgeFallback: 'Mode secours (Local)',
    fallbackNoteRate: 'Quota Gemini atteint — réponse via le mode local.',
    fallbackNoteTimeout: 'Délai Gemini dépassé — réponse via le mode local.',
    fallbackNoteOffline: 'Serveur Gemini indisponible — réponse via le mode local.',
    suggestions: [
      'Couleurs disponibles VF 5 ?',
      'Quel véhicule sous 500M VND ?',
      'Bornes près du marché Ben Thanh',
    ],
  },
  de: {
    dialogLabel: 'VINf21 KI-Assistent',
    title: 'VINf21 KI-Assistent',
    status: 'Online · 24/7 Hilfe',
    backLabel: 'Zurück zu den Optionen',
    clearLabel: 'Unterhaltung löschen',
    closeLabel: 'KI-Assistent schließen',
    openLabel: 'VINf21 KI-Assistent öffnen',
    mascotGreet: 'Hallo! Hilfe bei der Fahrzeugwahl?',
    welcomeTitle: 'Hallo! Wie kann ich Ihnen helfen?',
    welcomeSubtitle: 'Wählen Sie unten eine Option aus:',
    opt1Title: '1. Zum Fahrzeugberater',
    opt1Desc: 'Passendes Modell nach Budget, Reichweite & Bedarf finden',
    opt2Title: '2. KI-Assistent fragen',
    opt2Desc: 'Preise, Farben, Vergleiche, nächste Ladestationen, Finanzierung...',
    placeholder: 'Fragen zu Modellen, Farben, Ladestationen...',
    sendLabel: 'Senden',
    thinking: 'Denke nach und prüfe Daten…',
    greetingMsg:
      'Hallo! Fragen Sie nach **Preisen, Farben, Vergleichen, nächsten Ladestationen/Showrooms** oder **Kostenschätzungen** auf VINf21.',
    badgeGemini: 'Gemini KI',
    badgeFallback: 'Fallback-Modus (Lokal)',
    fallbackNoteRate: 'Gemini-Limit erreicht — Antwort über lokalen Fallback.',
    fallbackNoteTimeout: 'Gemini-Zeitüberschreitung — Antwort über lokalen Fallback.',
    fallbackNoteOffline: 'Gemini-Server nicht erreichbar — Antwort über lokalen Fallback.',
    suggestions: [
      'Wie viele Farben hat der VF 5?',
      'Welches E-Auto unter 500 Mio. VND?',
      'Ladestationen nahe Ben Thanh',
    ],
  },
};

function getLang() {
  const code = (document.documentElement.lang || 'vi').slice(0, 2).toLowerCase();
  return COPY[code] ? code : 'vi';
}

function escapeHTML(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatBotText(text) {
  return escapeHTML(text)
    .replace(/(^|\n)[*-]\s+/g, '$1• ')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

function sleep(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function loadHistory() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw)
      ? raw.filter((m) => !m.pending).slice(-MAX_MESSAGES)
      : [];
  } catch {
    return [];
  }
}

function saveHistory(messages) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(messages.filter((m) => !m.pending).slice(-MAX_MESSAGES)),
    );
  } catch {}
}

export function mountChatbot({ pageURL, prefix = './' }) {
  if (document.getElementById('vf-chatbot')) return;

  const advisorHref = `${pageURL('catalog')}#ev-advisor`;
  const mascotWebp = `${prefix}assets/shared/chatbot-mascot.webp`;
  const mascotPng = `${prefix}assets/shared/chatbot-mascot.png`;
  const avatarWebp = `${prefix}assets/shared/chatbot-avatar.webp`;
  const avatarPng = `${prefix}assets/shared/chatbot-avatar.png`;

  const avatarMarkup = (size = 32) => `
    <picture>
      <source srcset="${avatarWebp}" type="image/webp" />
      <img src="${avatarPng}" alt="" width="${size}" height="${size}" decoding="async" />
    </picture>`;

  const ui = COPY[getLang()];
  const wrapper = document.createElement('div');
  wrapper.id = 'vf-chatbot';
  wrapper.className = 'vf-chatbot';
  wrapper.innerHTML = `
    <div
      id="vf-chatbot-panel"
      class="vf-chatbot-panel"
      role="dialog"
      aria-label="${escapeHTML(ui.dialogLabel)}"
      aria-modal="false"
      aria-hidden="true"
    >
      <header class="vf-chatbot-header">
        <div class="vf-chatbot-header-left">
          <button
            type="button"
            class="vf-chatbot-back"
            data-cb-back
            aria-label="${escapeHTML(ui.backLabel)}"
            hidden
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div class="vf-chatbot-avatar" data-cb-header-avatar aria-hidden="true">
            ${avatarMarkup(38)}
          </div>
          <div class="vf-chatbot-title">
            <strong data-cb-i18n="title">${escapeHTML(ui.title)}</strong>
            <small><span class="vf-chatbot-online-dot" aria-hidden="true"></span><span data-cb-i18n="status">${escapeHTML(ui.status)}</span></small>
          </div>
        </div>
        <div class="vf-chatbot-header-actions">
          <button
            type="button"
            class="vf-chatbot-icon-btn"
            data-cb-clear
            aria-label="${escapeHTML(ui.clearLabel)}"
            title="${escapeHTML(ui.clearLabel)}"
            hidden
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
          </button>
          <button
            type="button"
            class="vf-chatbot-icon-btn"
            data-cb-close
            aria-label="${escapeHTML(ui.closeLabel)}"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      <div class="vf-chatbot-menu" data-cb-menu>
        <div class="vf-chatbot-welcome">
          <p class="vf-chatbot-greeting" data-cb-i18n="welcomeTitle">${escapeHTML(ui.welcomeTitle)}</p>
          <p class="vf-chatbot-subtitle" data-cb-i18n="welcomeSubtitle">${escapeHTML(ui.welcomeSubtitle)}</p>
        </div>
        <div class="vf-chatbot-options">
          <a
            class="vf-chatbot-option vf-chatbot-option-primary"
            href="${advisorHref}"
            data-cb-option="recommend"
          >
            <span class="vf-chatbot-option-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6L12 2Z" />
              </svg>
            </span>
            <span class="vf-chatbot-option-text">
              <strong data-cb-i18n="opt1Title">${escapeHTML(ui.opt1Title)}</strong>
              <small data-cb-i18n="opt1Desc">${escapeHTML(ui.opt1Desc)}</small>
            </span>
            <span class="vf-chatbot-option-arrow" aria-hidden="true">→</span>
          </a>

          <button
            type="button"
            class="vf-chatbot-option"
            data-cb-option="ask"
          >
            <span class="vf-chatbot-option-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
              </svg>
            </span>
            <span class="vf-chatbot-option-text">
              <strong data-cb-i18n="opt2Title">${escapeHTML(ui.opt2Title)}</strong>
              <small data-cb-i18n="opt2Desc">${escapeHTML(ui.opt2Desc)}</small>
            </span>
            <span class="vf-chatbot-option-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <div class="vf-chatbot-chat" data-cb-chat hidden>
        <div class="vf-chatbot-messages" data-cb-messages role="log" aria-live="polite"></div>
        <div class="vf-chatbot-suggestions" data-cb-suggestions></div>
        <form class="vf-chatbot-form" data-cb-form>
          <input
            type="text"
            class="vf-chatbot-input"
            data-cb-input
            placeholder="${escapeHTML(ui.placeholder)}"
            autocomplete="off"
            maxlength="300"
          />
          <button
            type="submit"
            class="vf-chatbot-send"
            data-cb-send
            aria-label="${escapeHTML(ui.sendLabel)}"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
            </svg>
          </button>
        </form>
      </div>
    </div>

    <div class="vf-chatbot-mascot-wrap" data-cb-mascot-wrap>
      <div class="vf-chatbot-greet-bubble" data-cb-greet role="status" aria-hidden="true">
        <span data-cb-i18n="mascotGreet">${escapeHTML(ui.mascotGreet)}</span>
      </div>
      <button
        type="button"
        class="vf-chatbot-launcher"
        data-cb-launcher
        aria-expanded="false"
        aria-controls="vf-chatbot-panel"
        aria-label="${escapeHTML(ui.openLabel)}"
      >
        <picture class="vf-chatbot-mascot-pic">
          <source srcset="${mascotWebp}" type="image/webp" />
          <img
            src="${mascotPng}"
            alt="VINf21 AI Mascot"
            width="240"
            height="313"
            decoding="async"
          />
        </picture>
      </button>
    </div>
  `;

  document.body.appendChild(wrapper);

  const panel = wrapper.querySelector('#vf-chatbot-panel');
  const launcher = wrapper.querySelector('[data-cb-launcher]');
  const headerAvatar = wrapper.querySelector('[data-cb-header-avatar]');
  const greetBubble = wrapper.querySelector('[data-cb-greet]');
  const closeBtn = wrapper.querySelector('[data-cb-close]');
  const backBtn = wrapper.querySelector('[data-cb-back]');
  const clearBtn = wrapper.querySelector('[data-cb-clear]');
  const menuView = wrapper.querySelector('[data-cb-menu]');
  const chatView = wrapper.querySelector('[data-cb-chat]');
  const recommendLink = wrapper.querySelector('[data-cb-option="recommend"]');
  const askBtn = wrapper.querySelector('[data-cb-option="ask"]');
  const messagesEl = wrapper.querySelector('[data-cb-messages]');
  const suggestionsEl = wrapper.querySelector('[data-cb-suggestions]');
  const form = wrapper.querySelector('[data-cb-form]');
  const input = wrapper.querySelector('[data-cb-input]');
  const sendBtn = wrapper.querySelector('[data-cb-send]');

  let isOpen = false;
  let mode = 'menu'; // 'menu' | 'chat'
  let history = loadHistory();
  let pendingController = null;
  let isBusy = false;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyLangUI() {
    const t = COPY[getLang()];
    panel.setAttribute('aria-label', t.dialogLabel);
    backBtn.setAttribute('aria-label', t.backLabel);
    clearBtn.setAttribute('aria-label', t.clearLabel);
    clearBtn.setAttribute('title', t.clearLabel);
    closeBtn.setAttribute('aria-label', t.closeLabel);
    launcher.setAttribute('aria-label', isOpen ? t.closeLabel : t.openLabel);
    input.placeholder = t.placeholder;
    sendBtn.setAttribute('aria-label', t.sendLabel);
    wrapper.querySelectorAll('[data-cb-i18n]').forEach((node) => {
      const key = node.dataset.cbI18n;
      if (t[key]) node.textContent = t[key];
    });
  }

  new MutationObserver(applyLangUI).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });

  // Gentle one-time initial greeting bubble that auto-hides so it never obscures content
  try {
    if (!sessionStorage.getItem(GREET_SEEN_KEY) && !prefersReducedMotion()) {
      setTimeout(() => {
        if (!isOpen) {
          greetBubble.classList.add('is-visible');
          sessionStorage.setItem(GREET_SEEN_KEY, '1');
          setTimeout(() => greetBubble.classList.remove('is-visible'), 4800);
        }
      }, 1400);
    }
  } catch {}

  function buildLinkHref(link) {
    if (link.external && link.href) return link.href;
    const base = pageURL(link.page, link.query || '');
    return link.hash ? `${base}${link.hash}` : base;
  }

  function renderLinksMarkup(links) {
    if (!links?.length) return '';
    return `<div class="vf-chatbot-links">${links
      .map((link) => {
        const href = escapeHTML(buildLinkHref(link));
        const isDir = link.kind === 'directions' || link.external;
        const attrs = link.external
          ? ' target="_blank" rel="noopener noreferrer"'
          : '';
        const icon = isDir
          ? '<svg class="vf-chatbot-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"/></svg>'
          : '';
        return `<a class="vf-chatbot-link${isDir ? ' is-directions' : ''}" href="${href}"${attrs}>${icon}<span>${escapeHTML(link.label)}</span>${isDir ? '' : ' →'}</a>`;
      })
      .join('')}</div>`;
  }

  function renderProviderMeta(msg) {
    if (!msg.provider) return '';
    const t = COPY[getLang()];
    const isGemini = msg.provider === 'gemini';
    const label = isGemini ? t.badgeGemini : t.badgeFallback;
    const note = !isGemini && msg.fallbackNote
      ? `<span class="vf-chatbot-fallback-note">${escapeHTML(msg.fallbackNote)}</span>`
      : '';
    return `<div class="vf-chatbot-meta"><span class="vf-chatbot-badge ${isGemini ? 'is-gemini' : 'is-fallback'}">${escapeHTML(label)}</span>${note}</div>`;
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  function setBusy(nextBusy) {
    isBusy = nextBusy;
    sendBtn.disabled = nextBusy;
    suggestionsEl.classList.toggle('is-disabled', nextBusy);
    headerAvatar.classList.toggle('is-thinking', nextBusy);
  }

  function renderSuggestions(items) {
    const list = items?.length ? items : COPY[getLang()].suggestions;
    if (!list.length) {
      suggestionsEl.innerHTML = '';
      suggestionsEl.hidden = true;
      return;
    }
    suggestionsEl.hidden = false;
    suggestionsEl.innerHTML = list
      .slice(0, 3)
      .map(
        (text) =>
          `<button type="button" class="vf-chatbot-chip" data-cb-chip="${escapeHTML(text)}">${escapeHTML(text)}</button>`,
      )
      .join('');
  }

  function createMessageNode(msg, animate = false) {
    const el = document.createElement('div');
    el.className = `vf-chatbot-msg is-${msg.role}${animate ? ' is-entering' : ''}`;
    if (msg.role === 'user') {
      el.innerHTML = `<div class="vf-chatbot-bubble">${escapeHTML(msg.text)}</div>`;
      return el;
    }
    const botAvatar = `<div class="vf-chatbot-msg-avatar${msg.pending ? ' is-thinking' : ''}" aria-hidden="true">${avatarMarkup(28)}</div>`;
    if (msg.pending) {
      el.classList.add('is-pending');
      el.innerHTML = `${botAvatar}<div class="vf-chatbot-bubble">
        <div class="vf-chatbot-thinking">
          <span class="vf-chatbot-typing" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="vf-chatbot-thinking-label">${escapeHTML(COPY[getLang()].thinking)}</span>
        </div>
      </div>`;
      return el;
    }
    el.innerHTML = `${botAvatar}<div class="vf-chatbot-bubble"><div class="vf-chatbot-text">${formatBotText(msg.text)}</div>${renderLinksMarkup(msg.links)}${renderProviderMeta(msg)}</div>`;
    return el;
  }

  function renderMessages() {
    const t = COPY[getLang()];
    if (!history.length) {
      history = [
        {
          role: 'bot',
          text: t.greetingMsg,
          links: [],
          suggestions: t.suggestions,
        },
      ];
    }

    messagesEl.replaceChildren(
      ...history.map((msg) => createMessageNode(msg, false)),
    );

    const lastBot = [...history]
      .reverse()
      .find((m) => m.role === 'bot' && !m.pending);
    renderSuggestions(lastBot?.suggestions || t.suggestions);
    scrollToBottom();
  }

  async function revealBotMessage(node, finalMsg, signal) {
    node.classList.remove('is-pending');
    node.classList.add('is-entering');
    const av = node.querySelector('.vf-chatbot-msg-avatar');
    if (av) av.classList.remove('is-thinking');
    const bubble = node.querySelector('.vf-chatbot-bubble');
    bubble.innerHTML = '<div class="vf-chatbot-text"></div>';
    const textEl = bubble.querySelector('.vf-chatbot-text');

    if (prefersReducedMotion()) {
      textEl.innerHTML = formatBotText(finalMsg.text);
    } else {
      const tokens = finalMsg.text.split(/(\s+)/);
      const step = Math.max(2, Math.ceil(tokens.length / 42));
      let shown = '';
      for (let i = 0; i < tokens.length; i += step) {
        if (signal.aborted) return;
        shown += tokens.slice(i, i + step).join('');
        textEl.innerHTML = formatBotText(shown);
        scrollToBottom();
        await sleep(20, signal);
      }
      if (signal.aborted) return;
      textEl.innerHTML = formatBotText(finalMsg.text);
    }

    if (!signal.aborted) {
      if (finalMsg.links?.length) {
        bubble.insertAdjacentHTML('beforeend', renderLinksMarkup(finalMsg.links));
      }
      const metaHtml = renderProviderMeta(finalMsg);
      if (metaHtml) {
        bubble.insertAdjacentHTML('beforeend', metaHtml);
      }
    }
    scrollToBottom();
  }

  function setMode(nextMode) {
    mode = nextMode;
    const inChat = mode === 'chat';
    menuView.hidden = inChat;
    chatView.hidden = !inChat;
    backBtn.hidden = !inChat;
    clearBtn.hidden = !inChat;
    if (inChat) {
      renderMessages();
      chatView.classList.remove('is-view-enter');
      void chatView.offsetWidth;
      chatView.classList.add('is-view-enter');
      requestAnimationFrame(() => input.focus());
    } else {
      menuView.classList.remove('is-view-enter');
      void menuView.offsetWidth;
      menuView.classList.add('is-view-enter');
    }
  }

  function setOpen(nextOpen) {
    isOpen = nextOpen;
    const t = COPY[getLang()];
    wrapper.classList.toggle('is-open', isOpen);
    greetBubble.classList.remove('is-visible');
    panel.setAttribute('aria-hidden', String(!isOpen));
    launcher.setAttribute('aria-expanded', String(isOpen));
    launcher.setAttribute('aria-label', isOpen ? t.closeLabel : t.openLabel);
    if (isOpen) {
      setMode('menu');
    }
  }

  async function handleUserQuestion(rawText) {
    const text = String(rawText || '').trim();
    if (!text || isBusy) return;

    if (pendingController) {
      pendingController.abort();
      pendingController = null;
    }

    const lang = getLang();
    const t = COPY[lang];
    const recentTurns = history
      .filter((m) => !m.pending && (m.role === 'user' || m.role === 'bot'))
      .slice(-MAX_SEND_HISTORY)
      .map((m) => ({ role: m.role, text: m.text }));

    const localReply = answerQuestion(text);
    const userMsg = { role: 'user', text };
    const pendingMsg = { role: 'bot', pending: true, text: '' };

    history.push(userMsg, pendingMsg);
    const userNode = createMessageNode(userMsg, true);
    const botNode = createMessageNode(pendingMsg, true);
    messagesEl.append(userNode, botNode);
    scrollToBottom();

    const controller = new AbortController();
    pendingController = controller;
    setBusy(true);

    const startedAt = Date.now();
    let finalText = localReply.answer;
    let finalLinks = localReply.links || [];
    let finalSuggestions = localReply.suggestions || t.suggestions;
    let provider = 'fallback';
    let fallbackNote = '';

    try {
      const data = await api('chat', {
        method: 'POST',
        signal: controller.signal,
        body: {
          message: text,
          history: recentTurns,
          lang,
        },
      });
      if (typeof data?.reply === 'string' && data.reply.trim()) {
        finalText = data.reply.trim();
        provider = data.provider || 'gemini';
        if (Array.isArray(data.links) && data.links.length) {
          finalLinks = data.links;
        } else if (data.toolsUsed?.length) {
          finalLinks = [];
        }
        if (Array.isArray(data.suggestions) && data.suggestions.length) {
          finalSuggestions = data.suggestions;
        }
      }
    } catch (err) {
      provider = 'fallback';
      if (err?.status === 429) fallbackNote = t.fallbackNoteRate;
      else if (err?.status === 504) fallbackNote = t.fallbackNoteTimeout;
      else fallbackNote = t.fallbackNoteOffline;
    }

    const elapsed = Date.now() - startedAt;
    if (!controller.signal.aborted && elapsed < MIN_THINK_MS) {
      await sleep(MIN_THINK_MS - elapsed, controller.signal);
    }

    if (controller.signal.aborted) {
      if (pendingController === controller) {
        pendingController = null;
        setBusy(false);
      }
      return;
    }

    const idx = history.indexOf(pendingMsg);
    if (idx === -1) {
      if (pendingController === controller) {
        pendingController = null;
        setBusy(false);
      }
      return;
    }

    const finalMsg = {
      role: 'bot',
      text: finalText,
      links: finalLinks,
      suggestions: finalSuggestions,
      provider,
      fallbackNote,
    };
    history[idx] = finalMsg;
    saveHistory(history);

    await revealBotMessage(botNode, finalMsg, controller.signal);

    if (!controller.signal.aborted) {
      renderSuggestions(finalMsg.suggestions);
    }

    if (pendingController === controller) {
      pendingController = null;
      setBusy(false);
      input.focus();
    }
  }

  launcher.addEventListener('click', () => {
    setOpen(!isOpen);
  });

  closeBtn.addEventListener('click', () => {
    setOpen(false);
    launcher.focus();
  });

  backBtn.addEventListener('click', () => {
    setMode('menu');
  });

  clearBtn.addEventListener('click', () => {
    if (pendingController) {
      pendingController.abort();
      pendingController = null;
    }
    setBusy(false);
    history = [];
    saveHistory(history);
    renderMessages();
    input.focus();
  });

  recommendLink.addEventListener('click', (event) => {
    const existingAdvisor = document.getElementById('ev-advisor');
    if (existingAdvisor) {
      event.preventDefault();
      existingAdvisor.open = true;
      existingAdvisor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setOpen(false);
    }
  });

  askBtn.addEventListener('click', () => {
    setMode('chat');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isBusy) return;
    const value = input.value.trim();
    if (!value) return;
    input.value = '';
    handleUserQuestion(value);
  });

  suggestionsEl.addEventListener('click', (event) => {
    if (isBusy) return;
    const chip = event.target.closest('[data-cb-chip]');
    if (!chip) return;
    handleUserQuestion(chip.dataset.cbChip);
  });

  messagesEl.addEventListener('click', (event) => {
    const link = event.target.closest('a.vf-chatbot-link');
    if (!link) return;
    if (link.hash === '#ev-advisor') {
      const existingAdvisor = document.getElementById('ev-advisor');
      if (existingAdvisor) {
        event.preventDefault();
        existingAdvisor.open = true;
        existingAdvisor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setOpen(false);
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      setOpen(false);
      launcher.focus();
    }
  });
}
