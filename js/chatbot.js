import { answerQuestion } from './chatbot-engine.js';
import { api } from './api.js';

const STORAGE_KEY = 'vinf21-chatbot-history';
const MAX_MESSAGES = 30;
const MIN_THINK_MS = 750;

const INITIAL_SUGGESTIONS = [
  'Giá xe VF 3',
  'So sánh VF 6 và VF 7',
  'Ô tô dưới 500 triệu',
];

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

export function mountChatbot({ pageURL }) {
  if (document.getElementById('vf-chatbot')) return;

  const advisorHref = `${pageURL('catalog')}#ev-advisor`;
  const wrapper = document.createElement('div');
  wrapper.id = 'vf-chatbot';
  wrapper.className = 'vf-chatbot';
  wrapper.innerHTML = `
    <div
      id="vf-chatbot-panel"
      class="vf-chatbot-panel"
      role="dialog"
      aria-label="Trợ lý ảo VINf21"
      aria-modal="false"
      aria-hidden="true"
    >
      <header class="vf-chatbot-header">
        <div class="vf-chatbot-header-left">
          <button
            type="button"
            class="vf-chatbot-back"
            data-cb-back
            aria-label="Quay lại 2 tùy chọn"
            hidden
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div class="vf-chatbot-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M12 3a7 7 0 0 0-7 7v3a4 4 0 0 0 4 4h1v3l4-3h1a4 4 0 0 0 4-4v-3a7 7 0 0 0-7-7Z" />
              <circle cx="9.5" cy="11" r="1.1" fill="currentColor" stroke="none" />
              <circle cx="14.5" cy="11" r="1.1" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <div class="vf-chatbot-title">
            <strong>Trợ lý VINf21</strong>
            <small><span class="vf-chatbot-online-dot" aria-hidden="true"></span>Đang hoạt động · Hỗ trợ 24/7</small>
          </div>
        </div>
        <div class="vf-chatbot-header-actions">
          <button
            type="button"
            class="vf-chatbot-icon-btn"
            data-cb-clear
            aria-label="Xóa cuộc trò chuyện"
            title="Xóa cuộc trò chuyện"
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
            aria-label="Đóng trợ lý ảo"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      <div class="vf-chatbot-menu" data-cb-menu>
        <div class="vf-chatbot-welcome">
          <p class="vf-chatbot-greeting">Xin chào! Tôi có thể giúp gì cho bạn?</p>
          <p class="vf-chatbot-subtitle">Chọn một trong hai tính năng bên dưới để bắt đầu:</p>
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
              <strong>1. Dẫn đến trang khuyến nghị</strong>
              <small>Mở Trợ lý chọn xe theo ngân sách, quãng đường &amp; nhu cầu</small>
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
              <strong>2. Đặt câu hỏi</strong>
              <small>Hỏi đáp giá xe, thông số, pin sạc, bảo hành, trả góp...</small>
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
            placeholder="Nhập câu hỏi của bạn..."
            aria-label="Nhập câu hỏi cho trợ lý ảo"
            autocomplete="off"
            maxlength="300"
          />
          <button
            type="submit"
            class="vf-chatbot-send"
            data-cb-send
            aria-label="Gửi câu hỏi"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
            </svg>
          </button>
        </form>
      </div>
    </div>

    <button
      type="button"
      class="vf-chatbot-launcher"
      data-cb-launcher
      aria-expanded="false"
      aria-controls="vf-chatbot-panel"
      aria-label="Mở trợ lý ảo VINf21"
    >
      <span class="vf-chatbot-launcher-pulse" aria-hidden="true"></span>
      <svg class="vf-chatbot-launcher-icon is-chat" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </svg>
      <svg class="vf-chatbot-launcher-icon is-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
      <span class="vf-chatbot-launcher-label">Trợ lý</span>
    </button>
  `;

  document.body.appendChild(wrapper);

  const panel = wrapper.querySelector('#vf-chatbot-panel');
  const launcher = wrapper.querySelector('[data-cb-launcher]');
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

  function buildLinkHref(link) {
    const base = pageURL(link.page, link.query || '');
    return link.hash ? `${base}${link.hash}` : base;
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
  }

  function renderSuggestions(items = INITIAL_SUGGESTIONS) {
    if (!items || !items.length) {
      suggestionsEl.innerHTML = '';
      suggestionsEl.hidden = true;
      return;
    }
    suggestionsEl.hidden = false;
    suggestionsEl.innerHTML = items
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
    if (msg.pending) {
      el.classList.add('is-pending');
      el.innerHTML = `<div class="vf-chatbot-bubble">
        <div class="vf-chatbot-thinking">
          <span class="vf-chatbot-typing" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="vf-chatbot-thinking-label">Đang suy nghĩ…</span>
        </div>
      </div>`;
      return el;
    }
    const linksMarkup = msg.links?.length
      ? `<div class="vf-chatbot-links">${msg.links
          .map(
            (link) =>
              `<a class="vf-chatbot-link" href="${escapeHTML(buildLinkHref(link))}">${escapeHTML(link.label)} →</a>`,
          )
          .join('')}</div>`
      : '';
    el.innerHTML = `<div class="vf-chatbot-bubble"><div class="vf-chatbot-text">${formatBotText(msg.text)}</div>${linksMarkup}</div>`;
    return el;
  }

  function renderMessages() {
    if (!history.length) {
      history = [
        {
          role: 'bot',
          text: 'Xin chào! Bạn muốn hỏi về **giá xe, thông số, so sánh** hay **pin & dịch vụ** nào của VINf21?',
          links: [],
          suggestions: INITIAL_SUGGESTIONS,
        },
      ];
    }

    messagesEl.replaceChildren(
      ...history.map((msg) => createMessageNode(msg, false)),
    );

    const lastBot = [...history]
      .reverse()
      .find((m) => m.role === 'bot' && !m.pending);
    renderSuggestions(lastBot?.suggestions || INITIAL_SUGGESTIONS);
    scrollToBottom();
  }

  async function revealBotMessage(node, fullText, links, signal) {
    node.classList.remove('is-pending');
    node.classList.add('is-entering');
    const bubble = node.querySelector('.vf-chatbot-bubble');
    bubble.innerHTML = '<div class="vf-chatbot-text"></div>';
    const textEl = bubble.querySelector('.vf-chatbot-text');

    if (prefersReducedMotion()) {
      textEl.innerHTML = formatBotText(fullText);
    } else {
      const tokens = fullText.split(/(\s+)/);
      const step = Math.max(2, Math.ceil(tokens.length / 45));
      let shown = '';
      for (let i = 0; i < tokens.length; i += step) {
        if (signal.aborted) return;
        shown += tokens.slice(i, i + step).join('');
        textEl.innerHTML = formatBotText(shown);
        scrollToBottom();
        await sleep(24, signal);
      }
      if (signal.aborted) return;
      textEl.innerHTML = formatBotText(fullText);
    }

    if (links?.length && !signal.aborted) {
      const linksEl = document.createElement('div');
      linksEl.className = 'vf-chatbot-links is-entering';
      linksEl.innerHTML = links
        .map(
          (link) =>
            `<a class="vf-chatbot-link" href="${escapeHTML(buildLinkHref(link))}">${escapeHTML(link.label)} →</a>`,
        )
        .join('');
      bubble.appendChild(linksEl);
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
    wrapper.classList.toggle('is-open', isOpen);
    panel.setAttribute('aria-hidden', String(!isOpen));
    launcher.setAttribute('aria-expanded', String(isOpen));
    launcher.setAttribute(
      'aria-label',
      isOpen ? 'Đóng trợ lý ảo VINf21' : 'Mở trợ lý ảo VINf21',
    );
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

    const recentTurns = history
      .filter((m) => !m.pending && (m.role === 'user' || m.role === 'bot'))
      .slice(-6)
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

    try {
      const data = await api('chat', {
        method: 'POST',
        signal: controller.signal,
        body: {
          message: text,
          history: recentTurns,
          context: localReply.intent !== 'fallback' ? localReply.answer : '',
        },
      });
      if (typeof data?.reply === 'string' && data.reply.trim()) {
        finalText = data.reply.trim();
      }
    } catch {
      // Fallback cleanly to the local self-trained model if Gemini/backend is unavailable
    }

    // Ensure a natural thinking pause so replies never feel abrupt
    const elapsed = Date.now() - startedAt;
    const targetDelay = MIN_THINK_MS + Math.min(450, Math.round(finalText.length * 1.1));
    if (!controller.signal.aborted && elapsed < targetDelay) {
      await sleep(targetDelay - elapsed, controller.signal);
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
      links: localReply.links || [],
      suggestions: localReply.suggestions || INITIAL_SUGGESTIONS,
    };
    history[idx] = finalMsg;
    saveHistory(history);

    await revealBotMessage(botNode, finalMsg.text, finalMsg.links, controller.signal);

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

  // Option 1: Navigate to Recommendations page (#ev-advisor on catalog.html)
  recommendLink.addEventListener('click', (event) => {
    const existingAdvisor = document.getElementById('ev-advisor');
    if (existingAdvisor) {
      event.preventDefault();
      existingAdvisor.open = true;
      existingAdvisor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setOpen(false);
    }
  });

  // Option 2: Switch to Ask a Question chat view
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
