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
      body: JSON.stringify(Object.assign({}, input, { signal: undefined })),
      signal: input.signal,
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
    if (words <= 4 && /^(thanks|thank you|thx|ok|okay|cool|nice|great|awesome)\b/.test(t)) return { text: 'Anytime! Happy to answer anything else.' };
    if (/^(how (can|do) i )?(contact|email|reach) (you|anish)$|^your email$/.test(t)) return { text: 'Email me at anish130905@gmail.com. I usually reply within a day.' };
    if (/^(show|open|see|view|download|send)( me)?( your| the)? (resume|cv)$|^(resume|cv)$|^show me your resume$/.test(t)) return { text: 'Here’s my resume: one page, zero bugs (I checked twice).', tool: ['show_resume', {}] };
    if (/^(show|open|list|see)( me)?( your| all)? projects$|^projects$/.test(t)) return { text: 'Here’s what I’ve built. Tap one to see it on the page.', tool: ['show_projects', {}] };
    if (/\b(can|could|shall) we (meet|talk|connect|have a call)|\b(schedule|book|set up|arrange) (a )?(meeting|call|chat)|\bmeet (you|anish)\b|\bhop on a call\b/.test(t)) return { text: 'I’d love to meet! Drop your details and I’ll get back to you personally (the real me, not just the AI).', tool: ['request_meeting', {}] };
    if (/\b(hire|hiring|recruit)\b.*\b(you|anish)\b|\b(job|internship|position|role) (offer|opening|for you)\b|\bare you (open|available) (to|for) (work|a job|an internship|internships|jobs|opportunities)\b/.test(t)) return { text: 'Thank you for thinking of me! Share a few details about the role and I’ll get back to you personally.', tool: ['request_meeting', { kind: 'job' }] };
    if (/\b(freelanc|quote|build (me|us|a|my)|make (me|us) a|develop (a|my)|need a (website|app|developer))/.test(t)) return { text: 'I’d love to help build it! Tell me a bit about the project and I’ll send you a plan.', tool: ['request_meeting', { kind: 'freelance' }] };
    if (/\b(collaborat|team up|partner (with|up)|join (my|our) (team|hackathon|project)|work together)\b/.test(t)) return { text: 'Always up for a good collaboration! Share the idea and I’ll reply personally.', tool: ['request_meeting', { kind: 'collab' }] };
    if (/\b(feedback|found a bug|report a bug|bug on|suggestion for (your|the) (site|website|portfolio))\b/.test(t)) return { text: 'Thanks for helping me improve! Leave your feedback below.', tool: ['request_meeting', { kind: 'feedback' }] };
    if (/\b(ask you (directly|personally)|message (you|anish)|leave (you )?a message|talk to (the )?real (you|anish)|talk to a human)\b/.test(t)) return { text: 'Sure! Send me your question and I’ll answer you myself.', tool: ['request_meeting', { kind: 'question' }] };
    if (/^(show|open|list|see)( me)?( your)? achievements$|^achievements$/.test(t)) return { text: 'A few things I’m genuinely proud of:', tool: ['show_achievements', {}] };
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
    if (input.signal && input.signal.aborted) return;   // visitor pressed Stop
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
  // One shared check per page: started as soon as the site opens (wakes the
  // sleeping Render backend + the AI), reused when the chat opens.
  let pending = null;
  function checkStatus() {
    const cached = sessionStorage.getItem('aiStatus');
    if (cached) { status = cached; return Promise.resolve(status); }
    if (pending) return pending;
    if (!window.API_BASE) return Promise.resolve((status = 'offline'));
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 70000);   // a sleeping server takes ~30-60s
    pending = fetch(window.API_BASE + '/api/chatbot/agent/health', ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .then((res) => (res && res.ok ? 'online' : 'offline'))
      .catch(() => 'offline')
      .then((s) => {
        clearTimeout(timer);
        status = s;
        pending = null;
        if (s === 'online') sessionStorage.setItem('aiStatus', s);
        window.dispatchEvent(new CustomEvent('ai-status', { detail: s }));
        return s;
      });
    return pending;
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

  /* ---------- human-in-the-loop request card ---------- */
  const HITL = {
    meeting: {
      title: 'Let’s talk', sub: 'Pick a time that suits you. I’ll confirm by email.',
      fields: [
        { name: 'availability', label: 'When are you free?', placeholder: 'e.g. Weekdays after 5 pm IST', required: true,
          chips: ['This week', 'Next week', 'Weekday evening', 'Weekend'] },
        { name: 'message', label: 'What would you like to talk about?', type: 'textarea', placeholder: 'A role, a project, a quick chat…', topic: true },
      ],
      send: 'Request a call', done: (n, e) => `I’ve got your request, ${n}. I’ll email ${e} to lock in a time.`,
    },
    job: {
      title: 'Job or internship', sub: 'Tell me about the role. I read every one myself.',
      fields: [
        { name: 'company', label: 'Company', placeholder: 'e.g. Acme Labs', detail: true },
        { name: 'role', label: 'Role', placeholder: 'e.g. Full-stack intern', detail: true, topic: true },
        { name: 'type', label: 'Type', detail: true, chips: ['Internship', 'Full-time', 'Part-time', 'Contract'], chipOnly: true },
        { name: 'message', label: 'Anything else?', type: 'textarea', placeholder: 'Stack, location, a link to the job post…' },
      ],
      send: 'Send opportunity', done: (n, e) => `Thank you, ${n}! I’ll review the role and reply to ${e} soon.`,
    },
    freelance: {
      title: 'Build something together', sub: 'Share the idea and I’ll send you a plan and a quote.',
      fields: [
        { name: 'project', label: 'What do you need?', placeholder: 'e.g. A website for my café', detail: true, required: true, topic: true },
        { name: 'budget', label: 'Budget', detail: true, chips: ['< ₹10k', '₹10k–50k', '₹50k+', 'Not sure'], chipOnly: true },
        { name: 'timeline', label: 'Timeline', detail: true, chips: ['ASAP', '2–4 weeks', '1–3 months', 'Flexible'], chipOnly: true },
        { name: 'message', label: 'Details', type: 'textarea', placeholder: 'Features, examples you like, links…' },
      ],
      send: 'Get a quote', done: (n, e) => `Sounds exciting, ${n}! I’ll email ${e} with next steps.`,
    },
    collab: {
      title: 'Team up', sub: 'Hackathon, open source or a side project. I’m in for good ideas.',
      fields: [
        { name: 'idea', label: 'The idea', placeholder: 'e.g. An AI tool for students', detail: true, required: true, topic: true },
        { name: 'message', label: 'How can I help?', type: 'textarea', placeholder: 'Your team, the event, the stack…' },
      ],
      send: 'Send idea', done: (n, e) => `Love it, ${n}! I’ll get back to you at ${e}.`,
    },
    question: {
      title: 'Ask me directly', sub: 'Some things are better answered by me. I’ll reply personally.',
      fields: [
        { name: 'message', label: 'Your question', type: 'textarea', placeholder: 'Ask me anything about my work…', required: true, topic: true },
      ],
      send: 'Send question', done: (n, e) => `Got it, ${n}. I’ll answer you at ${e}.`,
    },
    feedback: {
      title: 'Feedback on this site', sub: 'Found a bug or have an idea? Your name and email are optional.',
      optionalContact: true,
      fields: [
        { name: 'rating', label: 'How is it?', detail: true, chips: ['Love it', 'Good', 'Okay', 'Found a bug'], chipOnly: true },
        { name: 'message', label: 'Tell me more', type: 'textarea', placeholder: 'What worked, what didn’t…', topic: true },
      ],
      send: 'Send feedback', done: (n) => `Thanks${n ? ', ' + n : ''}! Every bit of feedback helps me improve.`,
    },
  };
  const HITL_ORDER = ['meeting', 'job', 'freelance', 'collab', 'question', 'feedback'];
  const HITL_TAB = { meeting: 'Meet', job: 'Job', freelance: 'Freelance', collab: 'Collab', question: 'Ask', feedback: 'Feedback' };

  function hitlCard(startKind, topic) {
    const card = el('div', 'hitl');
    const tabs = el('div', 'hitl-tabs');
    tabs.setAttribute('role', 'tablist');
    const body = el('div', 'hitl-body');
    // keep what the visitor typed when switching between kinds
    const saved = { name: '', email: '' };
    card.append(tabs, body);

    function draw(kind) {
      const cfg = HITL[kind];
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.kind === kind)));
      body.innerHTML = '';
      const head = el('div', 'hitl-head');
      const ht = el('div');
      ht.append(el('p', 'hitl-title', cfg.title), el('p', 'hitl-sub', cfg.sub));
      head.appendChild(ht);
      body.appendChild(head);

      const form = el('form', 'hitl-form');
      form.noValidate = true;
      const row = el('div', 'hitl-row');
      const input = (name, label, type, ph, req) => {
        const lab = el('label', 'hitl-field');
        lab.appendChild(el('span', null, label + (req ? '' : ' (optional)')));
        const i = el(type === 'textarea' ? 'textarea' : 'input');
        if (type !== 'textarea') i.type = type;
        i.name = name;
        i.placeholder = ph || '';
        i.maxLength = type === 'textarea' ? 1000 : 200;
        if (req) i.required = true;
        lab.appendChild(i);
        return { lab, i };
      };
      const nm = input('name', 'Name', 'text', 'Your name', !cfg.optionalContact);
      const em = input('email', 'Email', 'email', 'you@email.com', !cfg.optionalContact);
      nm.i.autocomplete = 'name'; em.i.autocomplete = 'email';
      nm.i.value = saved.name; em.i.value = saved.email;
      nm.i.addEventListener('input', () => { saved.name = nm.i.value; });
      em.i.addEventListener('input', () => { saved.email = em.i.value; });
      row.append(nm.lab, em.lab);
      form.appendChild(row);

      cfg.fields.forEach((f) => {
        if (f.chipOnly) {
          const lab = el('div', 'hitl-field');
          lab.appendChild(el('span', null, f.label));
          const hidden = el('input'); hidden.type = 'hidden'; hidden.name = f.name;
          if (f.detail) hidden.dataset.detail = '1';
          const chips = el('div', 'hitl-chips');
          f.chips.forEach((c) => {
            const b = el('button', 'hitl-chip', c); b.type = 'button';
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', () => {
              const on = hidden.value !== c;
              hidden.value = on ? c : '';
              chips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(on && x === b)));
            });
            chips.appendChild(b);
          });
          lab.append(chips, hidden);
          form.appendChild(lab);
          return;
        }
        const x = input(f.name, f.label, f.type || 'text', f.placeholder, f.required);
        if (f.detail) x.i.dataset.detail = '1';
        if (f.topic && topic && kind === startKind) x.i.value = topic;
        if (f.chips) {
          const chips = el('div', 'hitl-chips');
          f.chips.forEach((c) => {
            const b = el('button', 'hitl-chip', c); b.type = 'button';
            b.addEventListener('click', () => { x.i.value = x.i.value ? x.i.value + ', ' + c : c; x.i.focus(); });
            chips.appendChild(b);
          });
          x.lab.appendChild(chips);
        }
        form.appendChild(x.lab);
      });

      const foot = el('div', 'hitl-foot');
      const send = el('button', 'hitl-send', cfg.send + ' →'); send.type = 'submit';
      foot.append(send, el('span', 'hitl-trust', 'Goes only to me'));
      const note = el('p', 'hitl-note');
      form.append(foot, note);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        note.textContent = '';
        const bad = [...form.querySelectorAll('[required]')].find((i) => !i.value.trim() || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value.trim())));
        const emailGiven = em.i.value.trim();
        if (bad || (emailGiven && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailGiven))) {
          const target = bad || em.i;
          target.classList.add('is-invalid');
          target.addEventListener('input', () => target.classList.remove('is-invalid'), { once: true });
          note.textContent = target.type === 'email' ? 'Please check your email address.' : 'Please fill in “' + target.closest('label').firstChild.textContent + '”.';
          target.focus();
          return;
        }
        const data = { kind, details: {}, sessionId: sessionStorage.getItem('chatSessionId') || '' };
        form.querySelectorAll('input[name], textarea[name]').forEach((i) => {
          const v = i.value.trim();
          if (i.dataset.detail) { if (v) data.details[i.name] = v; } else data[i.name] = v;
        });
        send.disabled = true;
        send.classList.add('is-sending');
        send.textContent = 'Sending…';
        try {
          const r = await fetch(window.API_BASE + '/api/chatbot/meeting', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
          });
          const res = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(res.message || 'Could not send right now.');
          const first = (data.name || '').split(' ')[0];
          const done = el('div', 'hitl-done');
          done.append(el('span', 'hitl-check', '✓'), el('p', 'hitl-title', 'Sent!'), el('p', 'hitl-sub', cfg.done(first, data.email)));
          tabs.remove();
          body.replaceChildren(done);
        } catch (ex) {
          send.disabled = false;
          send.classList.remove('is-sending');
          send.textContent = cfg.send + ' →';
          note.textContent = (ex.message === 'Failed to fetch' ? 'Could not reach the server.' : ex.message) + ' You can also email anish130905@gmail.com.';
        }
      });
      body.appendChild(form);
    }

    HITL_ORDER.forEach((k) => {
      const b = el('button', 'hitl-tab', HITL_TAB[k]);
      b.type = 'button';
      b.dataset.kind = k;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => draw(k));
      tabs.appendChild(b);
    });
    draw(startKind);
    return card;
  }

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

    // Human in the loop: a request I answer personally (meeting, job, freelance,
    // collaboration, question, feedback). Saved + emailed to me.
    request_meeting(args) {
      const kind = HITL[args.kind] ? args.kind : 'meeting';
      const wrap = cardShell();
      wrap.appendChild(hitlCard(kind, args.topic || ''));
      return wrap;
    },

    // One social profile / contact link: name, handle, Open + Copy. Never shows a fake link.
    show_link(args) {
      const L = (SITE && SITE.links) || {};
      const NAMES = { linkedin: 'LinkedIn', x: 'X (Twitter)', github: 'GitHub', instagram: 'Instagram', youtube: 'YouTube', facebook: 'Facebook', leetcode: 'LeetCode', medium: 'Medium', devto: 'Dev.to', discord: 'Discord', telegram: 'Telegram', website: 'Website', email: 'Email' };
      let key = String(args.platform || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (key === 'twitter') key = 'x';
      let label = NAMES[key];
      let url = L[key];
      const m = /^custom(\d+)$/.exec(key);
      if (m) { const c = (L.custom || [])[+m[1]]; if (c) { label = c.label; url = c.url; } }
      if (!label || !window.isRealLink(url, m ? 'custom' : key)) return null;
      url = String(url).trim();
      const isEmail = key === 'email';
      let handle = url;
      if (!isEmail) {
        try { const u = new URL(url); handle = (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/+$/, ''); } catch (e) { /* keep url */ }
      }
      const wrap = cardShell();
      const card = el('div', 'link-card');
      const top = el('div', 'link-card-top');
      top.append(el('span', 'link-card-badge', label.slice(0, 2).toUpperCase()));
      const txt = el('div', 'link-card-txt');
      txt.append(el('span', 'link-card-name', label), el('span', 'link-card-handle', handle));
      top.appendChild(txt);
      const actions = el('div', 'link-card-actions');
      const open = el('a', 'email-btn email-btn-primary', isEmail ? 'Send email' : 'Open profile');
      open.href = isEmail ? 'mailto:' + url : url;
      if (!isEmail) { open.target = '_blank'; open.rel = 'noopener noreferrer'; }
      const copy = el('button', 'email-btn', isEmail ? 'Copy email' : 'Copy link');
      copy.type = 'button';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(url); } catch (e) {
          const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
        }
        copy.textContent = 'Copied ✓';
        setTimeout(() => { copy.textContent = isEmail ? 'Copy email' : 'Copy link'; }, 1800);
      });
      actions.append(open, copy);
      card.append(top, actions);
      wrap.appendChild(card);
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
