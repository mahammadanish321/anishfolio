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
  // One chat session per visit (kept across pages in this browser tab)
  // Remembered chat: same conversation after a reload or a return visit the same day.
  const SAVE_KEY = 'chatSaved';
  const today = new Date().toDateString();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { saved = null; }
  if (!saved || saved.day !== today || !Array.isArray(saved.items)) saved = null;
  const sessionId = (saved && saved.sessionId) || sessionStorage.getItem('chatSessionId') ||
    ((crypto.randomUUID && crypto.randomUUID()) || 'sess-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  sessionStorage.setItem('chatSessionId', sessionId);
  const log = saved ? saved.items.slice(-80) : [];   // {t:'u'|'b'|'ui'|'div', ...}
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ day: today, sessionId, items: log.slice(-80), history: history.slice(-24) })); } catch (e) { /* storage full or blocked */ }
  }
  window.addEventListener('pagehide', () => { if (log.length) persist(); });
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

  // When the answer points to my email: quick "Email me" + "Copy" buttons.
  const EMAIL = 'anish130905@gmail.com';
  // Light formatting for a finished reply, built with DOM nodes (never HTML):
  // **bold**, clickable https:// links, and "- " / "* " bullets as plain dots.
  function linkify(msg, text) {
    if (!msg) return;
    const clean = text.replace(/^[ \t]*[*-][ \t]+/gm, '• ').replace(/^#{1,6}[ \t]+/gm, '');
    if (!/\*\*|https?:\/\/|__/.test(clean) && clean === text) return;
    msg.textContent = '';
    clean.split(/(\*\*[^*\n]+\*\*|__[^_\n]+__)/).forEach((chunk) => {
      const bold = /^(\*\*|__).+\1$/.test(chunk);
      const target = bold ? msg.appendChild(document.createElement('strong')) : msg;
      const body = bold ? chunk.slice(2, -2) : chunk.replace(/\*\*/g, '');
      body.split(/(https?:\/\/[^\s<>"')]+)/).forEach((part, i) => {
        if (i % 2) {
          const url = part.replace(/[.,!?;:]+$/, '');
          const a = document.createElement('a');
          a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = url;
          target.appendChild(a);
          if (url.length < part.length) target.appendChild(document.createTextNode(part.slice(url.length)));
        } else if (part) target.appendChild(document.createTextNode(part));
      });
    });
  }

  // Email / Copy buttons inside the reply bubble that mentions the address.
  function addEmailCard(bubbleWrap) {
    const card = document.createElement('div');
    card.className = 'email-card';
    const label = document.createElement('span');
    label.className = 'email-card-addr';
    label.textContent = EMAIL;
    const mail = document.createElement('a');
    mail.className = 'email-btn email-btn-primary';
    mail.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Hi Anish — from your portfolio');
    mail.textContent = 'Email me';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'email-btn';
    copy.textContent = 'Copy';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
      } catch (e) {
        const t = document.createElement('textarea');
        t.value = EMAIL;
        document.body.appendChild(t);
        t.select();
        document.execCommand('copy');
        t.remove();
      }
      copy.textContent = 'Copied ✓';
      setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
    });
    const actions = document.createElement('div');
    actions.className = 'email-card-actions';
    actions.append(mail, copy);
    card.append(label, actions);
    const msg = bubbleWrap && bubbleWrap.querySelector('.msg');
    if (msg) {
      card.classList.add('is-inline');
      msg.appendChild(card);
      scrollChat();
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'msg-wrap is-bot is-ui';
    wrap.appendChild(card);
    messages.appendChild(wrap);
    scrollChat();
  }

  // 👍 / 👎 under an answer (saved to the session; visible in admin → Chats)
  function addFeedback(wrap, question, answer) {
    const bar = document.createElement('div');
    bar.className = 'msg-feedback';
    [['up', 'Helpful', '<path d="M7 10v11M7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 21H7"/>'],
     ['down', 'Not helpful', '<path d="M17 14V3M17 14l-4 7a2 2 0 0 1-3-2l1-5H5a2 2 0 0 1-2-2.3l1.3-7A2 2 0 0 1 6.3 3H17"/>']].forEach(([rating, label, path]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fb-btn';
      b.setAttribute('aria-label', label);
      b.title = label;
      b.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
      b.addEventListener('click', () => {
        bar.querySelectorAll('.fb-btn').forEach((x) => x.classList.toggle('is-on', x === b));
        if (!window.API_BASE) return;
        fetch(window.API_BASE + '/api/chatbot/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, question: question.slice(0, 500), answer: answer.slice(0, 600), rating }),
        }).catch(() => {});
      });
      bar.appendChild(b);
    });
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'fb-btn fb-copy';
    copy.setAttribute('aria-label', 'Copy reply');
    copy.title = 'Copy';
    const copyIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
    copy.innerHTML = copyIcon;
    copy.addEventListener('click', () => {
      const t = answer.replace(/\*\*/g, '');
      const ok = () => { copy.classList.add('is-on'); copy.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg><span>Copied</span>'; setTimeout(() => { copy.classList.remove('is-on'); copy.innerHTML = copyIcon; }, 1600); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => {});
      else { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { /* ignore */ } a.remove(); }
    });
    bar.appendChild(copy);
    wrap.appendChild(bar);
  }

  // Follow-up question buttons after an answer
  function addFollowUps(list) {
    messages.querySelectorAll('.chat-followups').forEach((x) => x.remove());
    if (!list || !list.length) return;
    const row = document.createElement('div');
    row.className = 'chat-followups';
    list.forEach((q) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip chip-follow';
      b.textContent = q;
      b.addEventListener('click', () => ask(q));
      row.appendChild(b);
    });
    messages.appendChild(row);
    scrollChat();
  }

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
    if (who !== 'user') {
      const prev = messages.lastElementChild;
      if (!prev || !prev.classList.contains('is-bot') || prev.classList.contains('msg-typing')) wrap.classList.add('has-avatar');
    }
    messages.appendChild(wrap);
    scrollChat();
    return wrap;
  }

  // Friendly header at the top of a new chat: who you're talking to.
  function addHero() {
    const hero = document.createElement('div');
    hero.className = 'chat-hero';
    const img = document.createElement('img');
    img.src = 'assets/avatar.jpg'; img.alt = ''; img.width = 64; img.height = 64;
    const name = document.createElement('p');
    name.className = 'chat-hero-name'; name.textContent = 'Chat with Anish';
    const sub = document.createElement('p');
    sub.className = 'chat-hero-sub';
    sub.textContent = 'An AI trained on my projects, experience and resume. Ask anything, or pick a question below.';
    const pills = document.createElement('div');
    pills.className = 'chat-hero-pills';
    ['Replies in seconds', 'Can book a meeting', 'Knows my work'].forEach((t) => {
      const s = document.createElement('span'); s.textContent = t; pills.appendChild(s);
    });
    hero.append(img, name, sub, pills);
    messages.prepend(hero);
  }

  function addTyping() {
    const el = document.createElement('div');
    el.className = 'msg msg-bot msg-typing';
    el.setAttribute('aria-label', 'Anish is typing');
    el.innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
    messages.appendChild(el);
    scrollChat();
    return el;
  }

  // Save each question + answer to the session (admin panel → Chats)
  // After the first answer: a friendly, fully optional "about you" card.
  function askAboutVisitor(afterWrap) {
    try { if (sessionStorage.getItem('visitorAsked')) return; sessionStorage.setItem('visitorAsked', '1'); } catch (e) { return; }
    const wrap = document.createElement('div');
    wrap.className = 'msg-wrap is-bot';
    const bubble = document.createElement('div');
    bubble.className = 'msg msg-bot about-card';
    const p = document.createElement('p');
    p.className = 'about-text';
    p.textContent = 'By the way, I’d love to know who I’m chatting with. Mind sharing a little about yourself? Fill in whatever you like, or just skip.';
    const form = document.createElement('form');
    form.className = 'about-form';
    const fields = [['name', 'Your name', 'e.g. Priya'], ['profession', 'What you do', 'e.g. Recruiter, student, founder'], ['location', 'Where you’re from', 'e.g. Bengaluru']];
    const inputs = {};
    fields.forEach(([k, label, ph]) => {
      const lab = document.createElement('label');
      lab.className = 'about-field';
      const span = document.createElement('span');
      span.textContent = label;
      const i = document.createElement('input');
      i.type = 'text'; i.name = k; i.placeholder = ph; i.maxLength = k === 'name' ? 80 : 100;
      if (k === 'name') i.autocomplete = 'given-name';
      lab.append(span, i);
      form.appendChild(lab);
      inputs[k] = i;
    });
    const row = document.createElement('div');
    row.className = 'about-actions';
    const send = document.createElement('button');
    send.type = 'submit'; send.className = 'about-send'; send.textContent = 'Share';
    const skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'about-skip'; skip.textContent = 'Skip';
    row.append(send, skip);
    form.appendChild(row);
    const done = (text) => { bubble.replaceChildren(Object.assign(document.createElement('p'), { className: 'about-text', textContent: text })); };
    skip.addEventListener('click', () => done('No problem! Ask me anything you like.'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = { sessionId, name: inputs.name.value.trim(), profession: inputs.profession.value.trim(), location: inputs.location.value.trim() };
      if (!data.name && !data.profession && !data.location) { done('No problem! Ask me anything you like.'); return; }
      try { sessionStorage.setItem('chatVisitor', JSON.stringify({ name: data.name, profession: data.profession, location: data.location })); } catch (e2) { /* ignore */ }
      if (window.API_BASE) {
        fetch(window.API_BASE + '/api/chatbot/visitor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true }).catch(() => {});
      }
      const first = data.name.split(' ')[0];
      done('Nice to meet you' + (first ? ', ' + first : '') + '! ' + (data.profession ? 'Always great to chat with a ' + data.profession.toLowerCase().replace(/^an? /, '') + '. ' : '') + 'What else would you like to know?');
    });
    bubble.append(p, form);
    wrap.appendChild(bubble);
    // place it after the first answer's follow-up chips
    const chips = messages.querySelector('.chat-followups');
    messages.insertBefore(wrap, chips ? chips.nextSibling : afterWrap.nextSibling);
    scrollChat();
  }

  // Follow new messages, but never push the start of the current answer out of
  // view: when an answer + its cards/forms are taller than the chat, stay at the
  // top of the answer and let the visitor scroll down to the rest.
  var activeReply = null;   // var: scrollChat may run before this line
  function scrollChat() {
    const bottom = messages.scrollHeight - messages.clientHeight;
    if (activeReply && activeReply.isConnected) {
      const top = activeReply.getBoundingClientRect().top - messages.getBoundingClientRect().top + messages.scrollTop - 8;
      messages.scrollTop = Math.min(bottom, top);
      return;
    }
    messages.scrollTop = bottom;
  }

  function saveExchange(question, answers) {
    if (!window.API_BASE) return;
    const msgs = [{ role: 'user', content: question.slice(0, 2000) }];
    if (answers.length) msgs.push({ role: 'assistant', content: answers.join('\n').slice(0, 2000) });
    fetch(window.API_BASE + '/api/chatbot/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, messages: msgs }),
      keepalive: true,
    }).catch(() => {});
  }

  // Site facts for the agent (AG-UI RunAgentInput.context). Text only, no images.
  let SITE = null;
  if (window.whenContent) window.whenContent.then((x) => { SITE = x; });
  function siteContext() {
    if (!SITE) return [];
    const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (/image|photo|thumbnail|cover|video|imageUrl/i.test(k) ? undefined : v)));
    const value = JSON.stringify(strip({
      intro: SITE.intro, experience: SITE.experience, projects: SITE.projects,
      achievements: SITE.achievements, blogs: (SITE.blogs || []).map((b) => ({ title: b.title, excerpt: b.excerpt })),
      vlogs: SITE.vlogs, sections: (SITE.sections || []).filter((x) => x.type === 'custom'),
    }));
    return value.length < 60000 ? [{ description: 'site_content', value }] : [];
  }

  // Conversation sent to the agent (AG-UI RunAgentInput.messages)
  const history = [];
  // Lets the voice call drop its conversation into this chat after hang-up.
  window.ChatBridge = {
    addCall(turns, duration) {
      const div = document.createElement('div');
      div.className = 'chat-call-divider';
      div.textContent = 'Voice call' + (duration ? ' · ' + duration : '');
      messages.appendChild(div);
      log.push({ t: 'div', text: div.textContent });
      turns.forEach((t) => log.push(t.role === 'tool' ? { t: 'ui', name: t.name, args: t.args } : { t: t.role === 'user' ? 'u' : 'b', text: t.content }));
      log.push({ t: 'div', text: 'Call ended' });
      let last = null;
      turns.forEach((t) => {
        if (t.role === 'tool') {
          const ui = window.AGUI && window.AGUI.renderTool(t.name, t.args);
          if (ui && last && last.classList.contains('is-bot')) { ui.classList.add('in-reply'); last.insertBefore(ui, last.querySelector('.msg-time')); }
          else if (ui) { const w = document.createElement('div'); w.className = 'msg-wrap is-bot is-ui'; w.appendChild(ui); messages.appendChild(w); }
          return;
        }
        last = addMessage(t.content, t.role === 'user' ? 'user' : 'bot');
        history.push({ id: 'c' + Date.now() + Math.random(), role: t.role === 'user' ? 'user' : 'assistant', content: t.content.slice(0, 1000) });
      });
      const end = document.createElement('div');
      end.className = 'chat-call-divider';
      end.textContent = 'Call ended';
      messages.appendChild(end);
      activeReply = null;
      scrollChat();
      persist();
    },
  };
  const threadId = 'thread_' + sessionId;

  let controller = null, stopped = false;
  const sendIcon = sendBtn.innerHTML;
  function setStopMode(on) {
    sendBtn.classList.toggle('is-stop', on);
    sendBtn.setAttribute('aria-label', on ? 'Stop answer' : 'Send');
    sendBtn.title = on ? 'Stop' : '';
    sendBtn.innerHTML = on ? '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/></svg>' : sendIcon;
  }
  function stopAnswer() {
    if (!busy) return;
    stopped = true;
    if (controller) controller.abort();
  }
  async function ask(question) {
    if (busy || !question.trim()) return;
    busy = true; stopped = false;
    controller = window.AbortController ? new AbortController() : null;
    setStopMode(true);
    suggestions.hidden = true;
    messages.querySelectorAll('.chat-followups').forEach((x) => x.remove());
    activeReply = null;
    addMessage(question, 'user');
    history.push({ id: 'u' + Date.now(), role: 'user', content: question.slice(0, 1000) });
    log.push({ t: 'u', text: question.slice(0, 1000) });
    let typing = addTyping();

    const logged = [];           // what the visitor saw, for the admin chat history
    let bubble = null; let replyWrap = null;           // bot message being streamed
    let text = '';
    let followUps = [];
    const toolArgs = {};         // toolCallId -> { name, args }

    function dropTyping() { if (typing) { typing.remove(); typing = null; } }
    // Human pacing: think ~1.3s, type word by word, pause before each card.
    const calm = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sleep = (ms) => new Promise((r) => setTimeout(r, calm ? ms : 0));
    const started = Date.now();
    const thinkFirst = () => sleep(Math.max(0, 1300 - (Date.now() - started)));
    let shown = '';   // text already typed into the bubble

    try {
      let visitor = null;
      try { visitor = JSON.parse(sessionStorage.getItem('chatVisitor') || 'null'); } catch (e) { visitor = null; }
      const input = { threadId, runId: 'run_' + Date.now(), messages: history.slice(-12), tools: [], context: [], visitor, signal: controller ? controller.signal : undefined };
      for await (const ev of window.AGUI.run(input)) {
        if (stopped) break;
        switch (ev.type) {
          case 'TEXT_MESSAGE_START':
            await thinkFirst();
            dropTyping();
            bubble = addMessage('', 'bot');
            replyWrap = bubble;
            activeReply = bubble;
            text = '';
            break;
          case 'TEXT_MESSAGE_CONTENT':
            if (!bubble) { await thinkFirst(); dropTyping(); bubble = addMessage('', 'bot'); replyWrap = bubble; activeReply = bubble; shown = ''; }
            text += ev.delta || '';
            {
              // type the new part a few words at a time
              const target = text.replace(/\*\*/g, '');
              const words = target.slice(shown.length).match(/\S+\s*|\s+/g) || [];
              const msgEl = bubble.querySelector('.msg');
              for (let w = 0; w < words.length; w += 2) {
                if (stopped) break;
                shown += words.slice(w, w + 2).join('');
                msgEl.textContent = shown;
                scrollChat();
                if (calm) await sleep(35);
              }
              if (stopped) break;
              shown = target;
              msgEl.textContent = shown;
            }
            break;
          case 'TEXT_MESSAGE_END':
            shown = '';
            if (text) {
              history.push({ id: ev.messageId, role: 'assistant', content: text });
              log.push({ t: 'b', text });
              logged.push(text);
              if (bubble) linkify(bubble.querySelector('.msg'), text);
              if (bubble && /anish130905@gmail\.com/i.test(text)) addEmailCard(bubble);
              if (bubble) addFeedback(bubble, question, text);
            }
            bubble = null;
            break;
          case 'TOOL_CALL_START':
            toolArgs[ev.toolCallId] = { name: ev.toolCallName, args: '' };
            break;
          case 'TOOL_CALL_ARGS':
            if (toolArgs[ev.toolCallId]) toolArgs[ev.toolCallId].args += ev.delta || '';
            break;
          case 'TOOL_CALL_END': {
            const call = toolArgs[ev.toolCallId];
            if (!call) break;
            let args = {};
            try { args = JSON.parse(call.args || '{}'); } catch (e) { /* ignore */ }
            // email already shown in the reply's own email strip: no second card
            if (call.name === 'show_link' && /^e-?mail$/i.test(String(args.platform || '')) && replyWrap && replyWrap.querySelector('.email-card')) break;
            // a short pause with typing dots, then the card
            if (calm) {
              dropTyping();
              typing = addTyping();
              await sleep(text || replyWrap ? 1200 : Math.max(0, 1300 - (Date.now() - started)));
            }
            dropTyping();
            if (stopped) break;
            const ui = window.AGUI.renderTool(call.name, args);
            if (ui) log.push({ t: 'ui', name: call.name, args });
            logged.push('[Showed ' + call.name.replace('show_', '').replace('_', ' ') + (args.indexes ? ' #' + args.indexes.join(',') : '') + ' cards]');
            if (ui) {
              // Cards belong to the reply: put them under its bubble, above the time/👍👎.
              if (replyWrap && replyWrap.isConnected) {
                ui.classList.add('in-reply');
                replyWrap.insertBefore(ui, replyWrap.querySelector('.msg-time'));
              } else {
                const wrap = document.createElement('div');
                wrap.className = 'msg-wrap is-bot is-ui';
                wrap.appendChild(ui);
                messages.appendChild(wrap);
              }
              scrollChat();
            }
            break;
          }
          case 'CUSTOM':
            if (ev.name === 'suggestions' && Array.isArray(ev.value)) followUps = ev.value.map(String).slice(0, 3);
            break;
          case 'RUN_ERROR':
            dropTyping();
            addMessage(ev.message || 'Something went wrong.', 'bot');
            logged.push(ev.message || 'Something went wrong.');
            break;
        }
      }
    } catch (err) {
      dropTyping();
      if (!stopped) addMessage('I can’t reach my brain right now. Try again in a moment.', 'bot');
    }

    dropTyping();
    if (stopped) {
      // keep what was typed so far, and say it was stopped
      const part = bubble ? bubble.querySelector('.msg').textContent.trim() : '';
      if (part) {
        history.push({ id: 'p' + Date.now(), role: 'assistant', content: part });
        log.push({ t: 'b', text: part });
        logged.push(part + ' [stopped]');
        linkify(bubble.querySelector('.msg'), part);
      }
      const note = document.createElement('p');
      note.className = 'msg-stopped';
      note.textContent = 'You stopped this answer';
      (bubble || replyWrap || messages).appendChild(note);
      scrollChat();
      saveExchange(question, logged);
      persist();
      busy = false; controller = null;
      setStopMode(false);
      if (!mobile.matches) input.focus();
      return;
    }
    setStopMode(false);
    await sleep(600);
    addFollowUps(followUps);
    saveExchange(question, logged);
    persist();
    if (replyWrap) { await sleep(1200); askAboutVisitor(replyWrap); }
    busy = false; controller = null;
    sendBtn.disabled = false;
    if (!mobile.matches) input.focus();
  }

  /* ---------- Online / offline dot (is the AI reachable?) ---------- */
  function setStatus(state) {
    document.querySelectorAll('.online-status').forEach((el) => {
      el.classList.toggle('is-offline', state === 'offline');
      el.classList.toggle('is-checking', state === 'checking');
      const dot = el.querySelector('.status-dot');
      el.textContent = '';
      if (dot) el.appendChild(dot);
      el.appendChild(document.createTextNode(state === 'offline' ? 'Offline' : state === 'checking' ? 'Waking up…' : 'Online'));
      el.title = state === 'checking' ? 'My AI is starting up. This can take up to a minute on the first visit.' : '';
    });
  }

  window.addEventListener('ai-status', (e) => setStatus(e.detail));

  function updateStatus() {
    if (!window.AGUI) return;
    setStatus('checking');
    window.AGUI.checkStatus().then((s) => {
      setStatus(s);
      // Still asleep? Try once more a bit later.
      if (s === 'offline') setTimeout(() => window.AGUI.checkStatus().then(setStatus), 20000);
    });
  }
  // Wake the AI as soon as the site opens, not when the chat is opened.
  updateStatus();

  function restoreChat() {
    if (Array.isArray(saved.history)) saved.history.forEach((m) => history.push(m));
    const note = document.createElement('div');
    note.className = 'chat-call-divider';
    note.textContent = 'Earlier today';
    messages.appendChild(note);
    let last = null, lastQ = '';
    log.forEach((it) => {
      if (it.t === 'u') { addMessage(it.text, 'user'); lastQ = it.text; last = null; }
      else if (it.t === 'b') { last = addMessage(it.text, 'bot'); linkify(last.querySelector('.msg'), it.text); addFeedback(last, lastQ, it.text); }
      else if (it.t === 'div') { const d = document.createElement('div'); d.className = 'chat-call-divider'; d.textContent = it.text; messages.appendChild(d); last = null; }
      else if (it.t === 'ui' && window.AGUI) {
        const ui = window.AGUI.renderTool(it.name, it.args || {});
        if (!ui) return;
        if (last) { ui.classList.add('in-reply'); last.insertBefore(ui, last.querySelector('.msg-time')); }
        else { const w = document.createElement('div'); w.className = 'msg-wrap is-bot is-ui'; w.appendChild(ui); messages.appendChild(w); }
      }
    });
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'chat-new';
    clear.textContent = 'Start a new chat';
    clear.addEventListener('click', () => {
      try { localStorage.removeItem(SAVE_KEY); sessionStorage.removeItem('chatSessionId'); } catch (e) { /* ignore */ }
      location.reload();
    });
    messages.appendChild(clear);
    suggestions.hidden = true;
    activeReply = null;
    messages.scrollTop = messages.scrollHeight;
  }

  /* ---------- Page-aware first questions ---------- */
  (function pageChips() {
    const page = /\/projects\/[a-z0-9-]+\/?$/.test(location.pathname) ? 'projects' : (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
    const sets = {
      projects: ['Which project are you proudest of?', 'What tech stack do you use?', 'Show me your AI projects', 'Can you build something for me?'],
      profile: ['What’s your education?', 'What are your skills?', 'Show me your resume', 'Are you open to work?'],
      achievements: ['What’s your biggest win?', 'Tell me about your hackathons', 'Show me your achievements', 'Are you open to work?'],
      blog: ['What do you write about?', 'Which post should I read first?', 'Show me your projects', 'Are you open to work?'],
      vlog: ['What are your videos about?', 'Show me your projects', 'What are your skills?', 'Are you open to work?'],
    };
    const list = sets[page];
    if (!list) return;
    suggestions.innerHTML = '';
    list.forEach((q) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = q; suggestions.appendChild(b); });
  })();

  /* ---------- Open / close ---------- */
  function openChat() {
    clearTimeout(teaserTimer);
    layout.classList.add('chat-open');
    panel.hidden = false;
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    if (mobile.matches) document.body.classList.add('chat-open-mobile');

    fitToKeyboard();
    if (!greeted && saved && log.length) {
      greeted = true;
      addHero();
      restoreChat();
    } else if (!greeted) {
      greeted = true;
      addHero();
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
  }  window.closeChat = closeChat;   // used by chat cards ("View on page" on phones)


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

  // ---- inviting launcher: photo + "Ask my AI", and a one-time greeting bubble ----
  if (fab) {
    fab.classList.add('is-pill');
    fab.innerHTML = '<span class="fab-photo"><img src="assets/avatar.jpg" alt=""><span class="chat-fab-dot"></span></span>' +
      '<span class="fab-text"><b>Chat with me</b><small>Online · chat or call</small></span>';
    let seen = false;
    try { seen = !!sessionStorage.getItem('fabGreeted'); } catch (e) { /* ignore */ }
    if (!seen) {
      setTimeout(() => {
        if (layout.classList.contains('chat-open') || document.querySelector('.fab-hello')) return;
        try { sessionStorage.setItem('fabGreeted', '1'); } catch (e) { /* ignore */ }
        const hi = document.createElement('div');
        hi.className = 'fab-hello';
        hi.setAttribute('role', 'dialog');
        hi.setAttribute('aria-label', 'Message from Anish');
        hi.innerHTML = '<button type="button" class="fab-hello-x" aria-label="Dismiss">×</button>' +
          '<p><b>Hi, I’m Anish 👋</b> Ask me about my projects, or hop on a quick call with me.</p>' +
          '<div class="fab-hello-actions"><button type="button" class="fab-hello-chat">Chat with me</button><button type="button" class="fab-hello-call">Call me</button></div>';
        document.body.appendChild(hi);
        const close = () => { hi.classList.add('is-leaving'); setTimeout(() => hi.remove(), 250); };
        hi.querySelector('.fab-hello-x').addEventListener('click', close);
        hi.querySelector('.fab-hello-chat').addEventListener('click', () => { close(); openChat(); });
        hi.querySelector('.fab-hello-call').addEventListener('click', () => { close(); openChat(); setTimeout(() => window.AICall && window.AICall.start(), 350); });
        setTimeout(() => { if (hi.isConnected) close(); }, 14000);
      }, 4500);
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layout.classList.contains('chat-open')) closeChat();
  });

  // Type bar grows with the message (like WhatsApp), up to ~5 lines.
  function autosize() {
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 2 + 'px';
  }
  input.addEventListener('input', autosize);

  // Enter sends (phones too: the keyboard shows "send"). Shift+Enter = new line.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!busy) form.requestSubmit();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) { if (sendBtn.classList.contains('is-stop')) stopAnswer(); return; }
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
    scrollChat();
  }
  if (vv) {
    vv.addEventListener('resize', fitToKeyboard);
    vv.addEventListener('scroll', fitToKeyboard);
  }

  /* ---------- Voice input (browsers with speech recognition) ---------- */
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Speech) {
    const mic = document.createElement('button');
    mic.type = 'button';
    mic.className = 'chat-mic';
    mic.setAttribute('aria-label', 'Speak your question');
    mic.title = 'Speak';
    mic.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    form.insertBefore(mic, sendBtn);
    let rec = null;
    mic.addEventListener('click', () => {
      if (rec) { rec.stop(); return; }
      rec = new Speech();
      rec.lang = navigator.language || 'en-US';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      const before = input.value ? input.value.trim() + ' ' : '';
      let finalText = '';
      mic.classList.add('is-listening');
      mic.setAttribute('aria-label', 'Stop listening');
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        input.value = (before + finalText + interim).slice(0, 500);
        input.dispatchEvent(new Event('input'));
      };
      const done = () => {
        mic.classList.remove('is-listening');
        mic.setAttribute('aria-label', 'Speak your question');
        rec = null;
        // send what was said
        if (finalText.trim()) form.requestSubmit();
      };
      rec.onend = done;
      rec.onerror = () => { finalText = ''; };
      try { rec.start(); } catch (e) { done(); }
    });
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
