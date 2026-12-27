// AG-UI client for the chat panel.
// Talks to POST /api/chatbot/agent, which streams AG-UI events over SSE:
//   RUN_STARTED, TEXT_MESSAGE_START / _CONTENT / _END,
//   TOOL_CALL_START / _ARGS / _END, RUN_FINISHED, RUN_ERROR
// Tool calls are frontend tools: they draw cards inside the chat (generative UI)
// and scroll the main page to the exact section / item.
// If the backend can't be reached, a small local agent answers common questions
// with the same events, so the experience still works offline / in development.
(function () {
  const { el } = window.siteUtil;
  let SITE = window.DEFAULT_CONTENT;
  window.whenContent.then((s) => { SITE = s; });

  /* ---------- transport: SSE over fetch ---------- */
  async function* streamRemote(input) {
    const resp = await fetch(window.API_BASE + '/api/chatbot/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(input),
    });
    if (!resp.ok || !resp.body) throw new Error('agent unavailable');
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let cut;
      while ((cut = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, cut);
        buf = buf.slice(cut + 2);
        const line = chunk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
        if (line) {
          try { yield JSON.parse(line); } catch (e) { /* skip bad chunk */ }
        }
      }
    }
  }

  /* ---------- local fallback agent (same AG-UI events) ---------- */
  // Common questions are answered here with keywords, so they never cost an
  // AI call. Only questions with no match go to the AI (if it's online).
  // Instant answers that need no AI: greetings, thanks, contact, and direct
  // "show me X" commands. Everything else goes to the AI (when it's online).
  function quickPlan(q) {
    const t = q.toLowerCase().trim().replace(/[!?.]+$/, '');
    const words = t.split(/\s+/).filter(Boolean).length;
    if (words <= 3 && /^(hi|hello|hey|yo|hola|namaste|good (morning|evening|afternoon))\b/.test(t)) return { text: 'Hi! I’m Anish. Ask me anything about my work, projects, or experience.' };
    if (words <= 4 && /^(thanks|thank you|thx|ok|okay|cool|nice|great|awesome)\b/.test(t)) return { text: 'Anytime! Anything else you’d like to know?' };
    if (/^(how (can|do) i )?(contact|email|reach) (you|anish)$|^your email$/.test(t)) return { text: 'Email me at anish130905@gmail.com. I usually reply within a day.' };
    if (/^(show|open|see|view|download|send)( me)?( your| the)? (resume|cv)$|^(resume|cv)$|^show me your resume$/.test(t)) return { text: 'Here’s my resume. You can read it here or download it.', tool: ['show_resume', {}] };
    if (/^(show|open|list|see)( me)?( your| all)? projects$|^projects$/.test(t)) return { text: 'Here’s what I’ve built. Tap one to see it on the page.', tool: ['show_projects', {}] };
    if (/\b(can|could|shall) we (meet|talk|connect|have a call)|\b(schedule|book|set up|arrange) (a )?(meeting|call|chat)|\bmeet (you|anish)\b|\bhop on a call\b/.test(t)) return { text: 'I’d be glad to meet! Leave your name, email and when you’re free, and I’ll get back to you personally.', tool: ['request_meeting', {}] };
    if (/^(show|open|list|see)( me)?( your)? achievements$|^achievements$/.test(t)) return { text: 'A few things I’m proud of:', tool: ['show_achievements', {}] };
    return null;
  }

  // Offline only (AI unreachable): best-effort keyword answers.
  function localPlan(q) {
    const quick = quickPlan(q);
    if (quick) return quick;
    const t = q.toLowerCase();
    const num = (t.match(/\b(\d+)\b/) || [])[1];
    const idx = num ? Number(num) : undefined;
    if (/your name|who are you|about yourself|introduce/.test(t)) return { text: 'I’m Mahammad Anish, a B.Tech student at Gargi Memorial Institute of Technology from Kolkata, passionate about full-stack development and AI. I build projects for fun and turn ideas into practical tools.' };
    if (/skill|tech|stack|language|framework/.test(t)) return { text: 'I work mostly with JavaScript, React, Node.js, Express and MongoDB, plus Python for AI projects, and tools like Cloudinary, JWT and the Gemini API.' };
    if (/where.*(live|from|based)|location|city/.test(t)) return { text: 'I’m based in Baruipur, Kolkata.' };
    if (/resume|\bcv\b/.test(t)) return { text: 'Here’s my resume.', tool: ['show_resume', {}] };
    if (/project|built|build|app\b/.test(t)) return { text: 'Here are some things I’ve built, like Shift (AI photo perspective fixer), Soon (AI job tracker) and Vesso (task manager).', tool: ['show_projects', { index: idx }] };
    if (/achiev|award|hackathon|won\b/.test(t)) return { text: 'My team CodeKnight was first runner-up (2nd place) at a hackathon in September 2025.', tool: ['show_achievements', { index: idx }] };
    if (/open to work|hire|available|freelance|intern/.test(t)) return { text: 'Yes, I’m open to work and internships! Email me at anish130905@gmail.com.' };
    return null;
  }

  const FALLBACK = { text: 'My AI brain is offline for a moment. Ask me about my projects, skills or resume, or email me at anish130905@gmail.com.' };

  async function* streamLocal(input) {
    const last = [...input.messages].reverse().find((m) => m.role === 'user');
    const plan = localPlan(last ? last.content : '') || FALLBACK;
    yield { type: 'RUN_STARTED', threadId: input.threadId, runId: input.runId };
    const messageId = 'local_' + Date.now();
    yield { type: 'TEXT_MESSAGE_START', messageId, role: 'assistant' };
    yield { type: 'TEXT_MESSAGE_CONTENT', messageId, delta: plan.text };
    yield { type: 'TEXT_MESSAGE_END', messageId };
    if (plan.tool) {
      const toolCallId = 'tool_' + Date.now();
      yield { type: 'TOOL_CALL_START', toolCallId, toolCallName: plan.tool[0] };
      yield { type: 'TOOL_CALL_ARGS', toolCallId, delta: JSON.stringify(plan.tool[1]) };
      yield { type: 'TOOL_CALL_END', toolCallId };
    }
    yield { type: 'RUN_FINISHED', threadId: input.threadId, runId: input.runId };
  }

  async function* run(input) {
    const last = [...input.messages].reverse().find((m) => m.role === 'user');
    // 1) greeting / thanks / direct "show me" command: instant, no AI cost
    if (last && quickPlan(last.content)) { yield* streamLocal(input); return; }
    // 2) AI offline → friendly fallback without trying
    // (even if the health check said offline, still try: Gemini recovers fast)
    // 3) ask the AI. If it fails before saying anything, answer locally instead,
    //    so every question gets a reply.
    let hadContent = false;
    try {
      for await (const ev of streamRemote(input)) {
        if (ev.type === 'RUN_ERROR' && !hadContent) break;
        if (ev.type === 'RUN_STARTED') continue;
        if (ev.type.startsWith('TEXT_MESSAGE') || ev.type.startsWith('TOOL_CALL')) hadContent = true;
        if (ev.type === 'RUN_FINISHED' && !hadContent) break;
        yield ev;
      }
      if (hadContent) { markStatus('online'); return; }
    } catch (e) { /* fall through to local */ }
    yield* streamLocal(input);
  }

  // A real AI answer proves it's online: update the green dot.
  function markStatus(s) {
    if (status === s) return;
    status = s;
    if (s === 'online') sessionStorage.setItem('aiStatus', s);
    window.dispatchEvent(new CustomEvent('ai-status', { detail: s }));
  }

  /* ---------- AI status: one tiny check per visit ---------- */
  let status = 'unknown';
  function checkStatus() {
    const cached = sessionStorage.getItem('aiStatus');
    if (cached) { status = cached; return Promise.resolve(status); }
    if (!window.API_BASE) return Promise.resolve((status = 'offline'));
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 8000);
    return fetch(window.API_BASE + '/api/chatbot/agent/health', ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .then((res) => (res && res.ok ? 'online' : 'offline'))
      .catch(() => 'offline')
      .then((s) => { clearTimeout(timer); status = s; if (s === 'online') sessionStorage.setItem('aiStatus', s); return s; });
  }

  /* ---------- page actions: scroll to the exact section / item ---------- */
  const onHome = () => Boolean(document.getElementById('home'));

  function focusOnPage(sectionId, itemId) {
    const target = (itemId && document.getElementById(itemId)) || document.getElementById(sectionId);
    if (!target) {
      // Not on the home page: go there, straight to the item.
      location.href = 'index.html#' + (itemId || sectionId);
      return;
    }
    const details = target.matches('details') ? target : target.querySelector('details');
    if (details) details.open = true;
    if (target.expand) target.expand();     // collapsed project on the home page
    target.scrollIntoView({ behavior: 'smooth', block: itemId ? 'center' : 'start' });
    target.classList.remove('agent-focus');
    void target.offsetWidth;
    target.classList.add('agent-focus');
    setTimeout(() => target.classList.remove('agent-focus'), 2400);
  }

  // On desktop the chat is a side drawer, so the page can move right away.
  // On phones the chat covers the page, so cards get a "View on page" button.
  const isMobile = () => window.matchMedia('(max-width: 860px)').matches;
  function autoFocus(sectionId, itemId) {
    if (onHome() && !isMobile()) focusOnPage(sectionId, itemId);
  }

  /* ---------- generative UI: cards inside the chat ---------- */
  function cardShell(title) {
    const wrap = el('div', 'agent-ui');
    if (title) wrap.appendChild(el('p', 'agent-ui-title', title));
    return wrap;
  }

  function viewButton(label, sectionId, itemId) {
    const b = el('button', 'agent-ui-link', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      if (isMobile() && window.closeChat) window.closeChat();
      setTimeout(() => focusOnPage(sectionId, itemId), isMobile() ? 320 : 0);
    });
    return b;
  }

  // args.indexes (or old args.index): only those items; nothing given → all.
  function pick(list, args) {
    const want = (Array.isArray(args.indexes) ? args.indexes : args.index != null ? [args.index] : [])
      .map(Number).filter((i) => i >= 1 && i <= list.length);
    if (want.length) return [...new Set(want)].map((i) => ({ item: list[i - 1], n: i }));
    return list.map((item, k) => ({ item, n: k + 1 }));
  }

  function shortDate(raw) {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? String(raw || '') : d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }

  const tools = {
    show_resume() {
      const url = (SITE.resume && SITE.resume.url) || 'assets/Document/Resume.pdf';
      const wrap = cardShell('Resume');
      const card = el('div', 'agent-card agent-resume');
      if (!isMobile()) {
        const frame = document.createElement('iframe');
        frame.src = url + '#toolbar=0&view=FitH';
        frame.title = 'Resume preview';
        frame.loading = 'lazy';
        card.appendChild(frame);
      } else {
        card.appendChild(el('p', 'agent-card-desc', 'Mahammad Anish — Resume (PDF)'));
      }
      const row = el('div', 'agent-card-actions');
      const open = el('a', 'agent-ui-link', 'Open');
      open.href = url; open.target = '_blank'; open.rel = 'noopener';
      const dl = el('a', 'agent-ui-link agent-ui-primary', 'Download');
      dl.href = (SITE.resume && SITE.resume.download) || url; dl.setAttribute('download', 'Mahammad-Anish-Resume.pdf');
      row.append(open, dl);
      card.appendChild(row);
      wrap.appendChild(card);
      return wrap;
    },

    show_experience(args) {
      const list = pick(SITE.experience || [], args);
      if (!list.length) return null;   // nothing to show: no empty card
      const wrap = cardShell('Experience');
      list.forEach(({ item, n }) => {
        const card = el('div', 'agent-card');
        card.append(
          el('p', 'agent-card-meta', item.date),
          el('p', 'agent-card-title', item.role),
          el('p', 'agent-card-sub', item.org),
          el('p', 'agent-card-desc', item.description),
          viewButton('View on page →', 'experience', 'exp-' + n)
        );
        wrap.appendChild(card);
      });
      autoFocus('experience', list.length === 1 ? 'exp-' + list[0].n : null);
      return wrap;
    },

    show_projects(args) {
      const cats = {};
      (SITE.projectCategories || []).forEach((c) => { cats[c.id] = c.label; });
      const list = pick(SITE.projects || [], args);
      if (!list.length) return null;   // nothing to show: no empty card
      const wrap = cardShell('Projects');
      list.forEach(({ item, n }) => {
        const card = el('div', 'agent-card');
        card.append(
          el('p', 'agent-card-meta', cats[item.category] || item.category || ''),
          el('p', 'agent-card-title', item.title),
          el('p', 'agent-card-desc agent-clamp', item.description),
          viewButton('View on page →', 'projects', 'project-' + n)
        );
        wrap.appendChild(card);
      });
      autoFocus('projects', list.length === 1 ? 'project-' + list[0].n : null);
      return wrap;
    },

    show_achievements(args) {
      const list = pick(SITE.achievements || [], args);
      if (!list.length) return null;   // nothing to show: no empty card
      const wrap = cardShell('Achievements');
      list.forEach(({ item, n }) => {
        const card = el('div', 'agent-card');
        if (item.imageUrl) card.appendChild(window.siteUtil.imageBox(item.imageUrl, 'agent-card-img'));
        card.append(
          el('p', 'agent-card-meta', shortDate(item.eventDate)),
          el('p', 'agent-card-title', item.title),
          el('p', 'agent-card-desc agent-clamp', item.description),
          viewButton('View on page →', 'achievements', 'achievement-' + n)
        );
        wrap.appendChild(card);
      });
      autoFocus('achievements', list.length === 1 ? 'achievement-' + list[0].n : null);
      return wrap;
    },

    // Side-by-side comparison of 2-3 projects
    compare_projects(args) {
      const list = pick(SITE.projects || [], args).slice(0, 3);
      if (list.length < 2) return null;
      const wrap = cardShell('Compare projects');
      const grid = el('div', 'compare-grid');
      grid.style.setProperty('--cols', list.length);
      list.forEach(({ item, n }) => {
        const d = item.docs || {};
        const col = el('div', 'compare-col');
        col.appendChild(el('p', 'compare-title', item.title));
        const row = (label, value) => {
          if (!value) return;
          const r = el('div', 'compare-row');
          r.append(el('span', 'compare-label', label), el('span', 'compare-value', value));
          col.appendChild(r);
        };
        row('Status', d.status);
        row('When', d.role);
        row('Stack', (d.stack || []).slice(0, 6).join(', '));
        const link = d.liveUrl || d.repoUrl;
        if (link) {
          const a = el('a', 'compare-link', d.liveUrl ? 'Live site ↗' : 'Code ↗');
          a.href = link;
          a.target = '_blank';
          a.rel = 'noopener';
          col.appendChild(a);
        }
        col.appendChild(viewButton('View on page →', 'projects', 'project-' + n));
        grid.appendChild(col);
      });
      wrap.appendChild(grid);
      return wrap;
    },

    // "Why hire me" pitch card
    hire_summary(args) {
      const points = (args.points || []).filter(Boolean).slice(0, 5);
      if (!points.length) return null;
      const wrap = cardShell('Why hire me');
      const card = el('div', 'hire-card');
      if (args.headline) card.appendChild(el('p', 'hire-headline', args.headline));
      const ul = el('ul', 'hire-points');
      points.forEach((p) => ul.appendChild(el('li', null, p)));
      card.appendChild(ul);
      const actions = el('div', 'hire-actions');
      const res = el('a', 'hire-btn hire-btn-primary', 'View resume');
      res.href = (SITE.resume && SITE.resume.url) || 'assets/Document/Resume.pdf';
      res.target = '_blank';
      res.rel = 'noopener';
      const mail = el('a', 'hire-btn', 'Email me');
      mail.href = 'mailto:anish130905@gmail.com?subject=' + encodeURIComponent('Opportunity for you — from your portfolio');
      actions.append(res, mail);
      card.appendChild(actions);
      wrap.appendChild(card);
      return wrap;
    },

    // Meeting request form: name, email, when they're free. Saved + emailed to me;
    // I reply personally (human in the loop).
    request_meeting() {
      const wrap = cardShell('Request a meeting');
      const form = el('form', 'meet-form');
      const field = (name, label, type, placeholder) => {
        const lab = el('label', 'meet-field');
        lab.appendChild(el('span', null, label));
        const input = el(type === 'textarea' ? 'textarea' : 'input');
        if (type !== 'textarea') input.type = type;
        input.name = name;
        input.placeholder = placeholder;
        input.required = name !== 'message';
        input.maxLength = name === 'message' ? 1000 : 200;
        lab.appendChild(input);
        form.appendChild(lab);
        return input;
      };
      field('name', 'Your name', 'text', 'e.g. Priya Sharma').autocomplete = 'name';
      field('email', 'Email', 'email', 'you@company.com').autocomplete = 'email';
      field('availability', 'When are you free?', 'text', 'e.g. Weekdays after 5 pm IST');
      field('message', 'What would you like to talk about? (optional)', 'textarea', 'A project, a role, a quick chat…');
      const send = el('button', 'meet-send', 'Send request');
      send.type = 'submit';
      const note = el('p', 'meet-note');
      form.append(send, note);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        data.sessionId = sessionStorage.getItem('chatSessionId') || '';
        send.disabled = true;
        send.textContent = 'Sending…';
        note.textContent = '';
        try {
          const r = await fetch(window.API_BASE + '/api/chatbot/meeting', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
          });
          const res = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(res.message || 'Could not send right now.');
          form.replaceWith(el('p', 'meet-done', 'Thanks, ' + data.name.split(' ')[0] + '! I’ve got your request and I’ll email you at ' + data.email + ' to set a time.'));
        } catch (ex) {
          send.disabled = false;
          send.textContent = 'Send request';
          note.textContent = (ex.message === 'Failed to fetch' ? 'Could not reach the server.' : ex.message) + ' You can also email anish130905@gmail.com.';
        }
      });
      wrap.appendChild(form);
      return wrap;
    },

    open_section(args) {
      const id = String(args.section || '').toLowerCase().replace(/[^a-z-]/g, '');
      const sectionId = id === 'intro' ? 'home' : id;
      autoFocus(sectionId);
      if (!isMobile() && onHome()) return null;
      const wrap = cardShell();
      wrap.appendChild(viewButton('Go to ' + (id || 'section') + ' →', sectionId));
      return wrap;
    },
  };

  function renderTool(name, args) {
    const fn = tools[name];
    if (!fn) return null;
    try { return fn(args || {}); } catch (e) { return null; }
  }

  window.AGUI = { run, renderTool, focusOnPage, checkStatus };
})();
