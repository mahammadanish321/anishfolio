// Chat persona: clicking the name opens a conversation with the AI version of Anish.
(function () {
  const sidebar = document.getElementById('sidebar');
  const layout = document.querySelector('.layout');
  const toggle = document.getElementById('chatToggle');
  const fab = document.getElementById('chatFab');
  const panel = document.getElementById('chatPanel');
  const closeBtn = document.getElementById('chatClose');
  const messages = document.getElementById('chatMessages');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const sendBtn = form.querySelector('.chat-send');
  const suggestions = document.getElementById('chatSuggestions');
  const teaser = document.getElementById('nameTeaser');
  const teaserText = document.getElementById('teaserText');

  const mobile = window.matchMedia('(max-width: 860px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sessionId = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
  let greeted = false;
  let busy = false;

  /* ---------- Teaser under the name: "typing…" then a short line ---------- */
  const lines = [
    'Hey, tap my name to chat',
    'Ask me about my projects',
    'Want to work together?',
  ];
  let lineIndex = 0;
  let teaserTimer = null;

  function runTeaser() {
    if (!teaser || !teaserText || layout.classList.contains('chat-open')) return;
    if (reduceMotion.matches) {
      teaser.classList.remove('is-typing');
      teaserText.textContent = lines[0];
      return;
    }
    teaser.classList.add('is-typing');
    teaserText.textContent = '';
    teaserTimer = setTimeout(() => {
      teaser.classList.remove('is-typing');
      teaserText.textContent = lines[lineIndex++ % lines.length];
      teaserTimer = setTimeout(runTeaser, 3200);
    }, 1400);
  }

  /* ---------- Messages ---------- */
  const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

  function addMessage(text, who) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-wrap ' + (who === 'user' ? 'is-user' : 'is-bot');

    const el = document.createElement('div');
    el.className = 'msg ' + (who === 'user' ? 'msg-user' : 'msg-bot');
    el.textContent = text;          // plain text only, never HTML

    const now = new Date();
    const time = document.createElement('time');
    time.className = 'msg-time';
    time.dateTime = now.toISOString();
    time.textContent = timeFormat.format(now);

    wrap.append(el, time);
    messages.appendChild(wrap);
    messages.scrollTop = messages.scrollHeight;
    return wrap;
  }

  function addTyping() {
    const el = document.createElement('div');
    el.className = 'msg msg-bot msg-typing';
    el.setAttribute('aria-label', 'Anish is typing');
    el.innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  async function ask(question) {
    if (busy || !question.trim()) return;
    busy = true;
    sendBtn.disabled = true;
    suggestions.hidden = true;
    addMessage(question, 'user');
    const typing = addTyping();

    let answer;
    try {
      const resp = await fetch(window.API_BASE + '/api/chatbot/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, sessionId }),
      });
      const data = await resp.json();
      answer = data.answer || data.error;
    } catch (err) {
      answer = null;
    }

    typing.remove();
    addMessage(
      answer || 'I can’t reach my brain right now. Try again in a moment.',
      'bot'
    );
    busy = false;
    sendBtn.disabled = false;
    if (!mobile.matches) input.focus();
  }

  /* ---------- Open / close ---------- */
  function openChat() {
    clearTimeout(teaserTimer);
    layout.classList.add('chat-open');
    panel.hidden = false;
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    if (mobile.matches) document.body.classList.add('chat-open-mobile');

    fitToKeyboard();
    if (!greeted) {
      greeted = true;
      const typing = addTyping();
      setTimeout(() => {
        typing.remove();
        addMessage('Hi! I’m Anish — well, the AI version of me. Ask me anything about my work.', 'bot');
      }, reduceMotion.matches ? 0 : 700);
    }
    input.focus();
  }

  function closeChat() {
    layout.classList.remove('chat-open');
    panel.hidden = true;
    fitToKeyboard();
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('chat-open-mobile');
    (document.activeElement === document.body || panel.contains(document.activeElement)) && fab.focus();
    runTeaser();
  }

  if (toggle) {
    toggle.addEventListener('click', () => {
      if (layout.classList.contains('chat-open')) closeChat();
      else openChat();
    });
  }

  closeBtn.addEventListener('click', closeChat);
  document.getElementById('chatBack').addEventListener('click', closeChat);

  // Keep scrolling inside the chat panel completely separate from the main page.
  panel.addEventListener('wheel', (e) => {
    if (!messages.contains(e.target)) {
      e.preventDefault();
      return;
    }
    const atTop = messages.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = messages.scrollTop + messages.clientHeight >= messages.scrollHeight - 1 && e.deltaY > 0;
    if (atTop || atBottom) e.preventDefault();
  }, { passive: false });
  fab.addEventListener('click', openChat);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layout.classList.contains('chat-open')) closeChat();
  });

  // Type bar grows with the message (like WhatsApp), up to ~5 lines.
  function autosize() {
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 2 + 'px';
  }
  input.addEventListener('input', autosize);

  // Desktop: Enter sends, Shift+Enter new line. Phones: Enter is a new line, the button sends.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !mobile.matches && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value;
    input.value = '';
    autosize();
    ask(q);
    if (mobile.matches) input.focus();   // keep the keyboard up, like a messenger
  });

  // Phones: keep the chat page exactly above the on-screen keyboard.
  const vv = window.visualViewport;
  function fitToKeyboard() {
    if (!vv || !mobile.matches || panel.hidden) {
      panel.style.height = '';
      panel.style.top = '';
      return;
    }
    panel.style.top = vv.offsetTop + 'px';
    panel.style.height = vv.height + 'px';
    messages.scrollTop = messages.scrollHeight;
  }
  if (vv) {
    vv.addEventListener('resize', fitToKeyboard);
    vv.addEventListener('scroll', fitToKeyboard);
  }

  suggestions.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) ask(chip.textContent);
  });

  // Rotating a phone to landscape (or resizing) shouldn't leave the page locked.
  mobile.addEventListener('change', () => {
    const open = layout.classList.contains('chat-open');
    document.body.classList.toggle('chat-open-mobile', open && mobile.matches);
  });

  runTeaser();
})();
