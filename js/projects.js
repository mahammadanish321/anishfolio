// Projects: each project picks a category, and the category decides how it is shown.
//   web      → laptop + phone with screenshots (desktopImage / mobileImage)
//   mobile   → phone only (mobileImage)
//   desktop  → laptop only (desktopImage)
//   backend  → terminal card with a code / API sample (code)
//   ai       → input → prediction card with confidence bars (ai)
// For now the list lives here; later the admin panel will provide it.
(function () {
  const list = document.getElementById('projectList');
  if (!list) return;

  const PROJECTS = [
    {
      category: 'web',
      title: 'AI Portfolio Chatbot',
      description:
        'A chat assistant built into this portfolio that answers questions about my work as if ' +
        'you were talking to me. It runs on a Node.js and Express backend, keeps the conversation ' +
        'in context, and stores my projects and details in MongoDB.',
      desktopImage: '',   // e.g. 'assets/projects/chatbot-desktop.webp'
      mobileImage: '',    // e.g. 'assets/projects/chatbot-mobile.webp'
    },
    {
      category: 'mobile',
      title: 'Expense Tracker App',
      description:
        'A mobile-first app for logging daily spending in a couple of taps. It groups expenses ' +
        'by category, shows a monthly summary, and works offline so nothing is lost on a bad connection.',
      mobileImage: '',
    },
    {
      category: 'desktop',
      title: 'Admin Dashboard',
      description:
        'A desktop dashboard for managing content, users and analytics in one place, with ' +
        'sortable tables, filters and charts. Built for wide screens where people do focused work.',
      desktopImage: '',
    },
    {
      category: 'backend',
      title: 'Task Manager API',
      description:
        'A REST API for managing tasks and teams, with sign-up and login, role-based access and ' +
        'pagination. Built with Node.js, Express and MongoDB, secured with JWT, and documented so ' +
        'other developers can plug into it quickly.',
      code:
        '$ curl -X POST /api/tasks \\\n' +
        '    -H "Authorization: Bearer <token>" \\\n' +
        '    -d \'{"title": "Ship v2", "priority": "high"}\'\n\n' +
        '201 Created\n' +
        '{\n' +
        '  "id": "66f1c2a9e4",\n' +
        '  "title": "Ship v2",\n' +
        '  "priority": "high",\n' +
        '  "status": "todo"\n' +
        '}',
    },
    {
      category: 'ai',
      title: 'Sentiment Classifier',
      description:
        'A machine-learning model that reads a product review and tells whether it is positive, ' +
        'neutral or negative. Trained in Python with scikit-learn and served through a small API ' +
        'so any app can call it.',
      ai: {
        input: '"Battery lasts all day and the screen is gorgeous."',
        outputs: [
          { label: 'Positive', value: 0.92 },
          { label: 'Neutral', value: 0.06 },
          { label: 'Negative', value: 0.02 },
        ],
      },
    },
  ];

  // ---------- helpers ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;   // always text, never HTML
    return node;
  }

  function roman(n) {
    const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '';
    for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
    return out;
  }

  // Placeholder chat shown on a screen until a screenshot is added
  function mockChat(lines) {
    const chat = el('div', 'mock-chat');
    lines.forEach(([text, mine]) => chat.appendChild(el('span', 'mock-bubble' + (mine ? ' mock-me' : ''), text)));
    return chat;
  }

  // Placeholder app list (phone) and dashboard (laptop)
  function mockList() {
    const box = el('div', 'mock-list');
    box.appendChild(el('span', 'mock-total', '₹12,480'));
    ['Food', 'Travel', 'Bills', 'Shopping'].forEach((t) => box.appendChild(el('span', 'mock-row', t)));
    return box;
  }

  function mockDashboard() {
    const box = el('div', 'mock-dash');
    const side = el('div', 'mock-side');
    const main = el('div', 'mock-main');
    const cards = el('div', 'mock-cards');
    cards.append(el('span'), el('span'), el('span'));
    const chart = el('div', 'mock-chart');
    [40, 65, 50, 80, 60, 90, 72].forEach((h) => {
      const b = el('span');
      b.style.height = h + '%';
      chart.appendChild(b);
    });
    main.append(cards, chart);
    box.append(side, main);
    return box;
  }

  // Terminal colours: escape the code first, then wrap known parts in spans.
  function highlight(code) {
    const esc = code.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    return esc
      .replace(/^(\$)/gm, '<span class="t-prompt">$1</span>')
      .replace(/^(\d{3} [A-Za-z ]+)$/gm, '<span class="t-ok">$1</span>')
      .replace(/^(\s*)(&quot;[^&]*?&quot;)(:\s*)(&quot;[^&]*?&quot;)?/gm, (m, sp, key, colon, val) =>
        sp + '<span class="t-key">' + key + '</span>' + colon + (val ? '<span class="t-str">' + val + '</span>' : ''));
  }

  function screen(className, image, alt, fallback) {
    const box = el('div', className);
    if (image) {
      const img = el('img', 'screen-img');
      img.src = image;
      img.alt = alt;
      img.loading = 'lazy';
      box.appendChild(img);
    } else {
      box.appendChild(fallback);
    }
    return box;
  }

  // ---------- one visual per category ----------
  const visuals = {
    web(p) {
      const wrap = el('div', 'devices');
      const laptop = el('div', 'laptop');
      laptop.appendChild(screen('laptop-screen', p.desktopImage, p.title + ' on desktop', mockChat([
        ['Hi! Ask me about my work.'], ['What do you build?', true], ['Full-stack web apps with Node.js and MongoDB.'],
      ])));
      laptop.appendChild(el('div', 'laptop-base'));
      const phone = el('div', 'phone');
      phone.appendChild(screen('phone-screen', p.mobileImage, p.title + ' on mobile', mockChat([
        ['Hi! 👋'], ['Open to work?', true], ['Yes!'],
      ])));
      wrap.append(laptop, phone);
      return wrap;
    },

    backend(p) {
      const term = el('div', 'terminal');
      const bar = el('div', 'terminal-bar');
      bar.append(el('span'), el('span'), el('span'));
      const body = el('pre', 'terminal-body');
      body.innerHTML = highlight(p.code || '');
      term.append(bar, body);
      return term;
    },

    mobile(p) {
      const wrap = el('div', 'devices devices--phone');
      const phone = el('div', 'phone');
      phone.appendChild(screen('phone-screen', p.mobileImage, p.title + ' on mobile', mockList()));
      wrap.appendChild(phone);
      return wrap;
    },

    desktop(p) {
      const wrap = el('div', 'devices devices--laptop');
      const laptop = el('div', 'laptop');
      laptop.appendChild(screen('laptop-screen', p.desktopImage, p.title + ' on desktop', mockDashboard()));
      laptop.appendChild(el('div', 'laptop-base'));
      wrap.appendChild(laptop);
      return wrap;
    },

    ai(p) {
      const d = p.ai || { input: '', outputs: [] };
      const card = el('div', 'ai-card');
      card.appendChild(el('p', 'ai-label', 'Input'));
      card.appendChild(el('p', 'ai-input', d.input));
      card.appendChild(el('p', 'ai-label', 'Prediction'));
      const bars = el('div', 'ai-bars');
      d.outputs.forEach((o, i) => {
        const row = el('div', 'ai-row' + (i === 0 ? ' is-top' : ''));
        const pct = Math.round(o.value * 100);
        const track = el('div', 'ai-track');
        const fill = el('div', 'ai-fill');
        fill.style.width = pct + '%';
        track.appendChild(fill);
        row.append(el('span', 'ai-name', o.label), track, el('span', 'ai-pct', pct + '%'));
        bars.appendChild(row);
      });
      card.appendChild(bars);
      // Shown on a tablet
      const tablet = el('div', 'tablet');
      const screenBox = el('div', 'tablet-screen');
      screenBox.appendChild(card);
      tablet.appendChild(screenBox);
      return tablet;
    },
  };

  // ---------- render ----------
  PROJECTS.forEach((p, i) => {
    const article = el('article', 'project project--' + p.category);
    const info = el('div', 'project-info');
    const head = el('header', 'project-head');
    const num = el('span', 'project-num', roman(i + 1) + '.');
    num.setAttribute('aria-hidden', 'true');
    head.append(num, el('h3', 'project-name', p.title));
    info.append(head, el('p', 'project-desc', p.description));
    const visual = (visuals[p.category] || visuals.web)(p);
    visual.setAttribute('aria-hidden', 'true');
    article.append(info, visual);
    list.appendChild(article);
  });
})();
