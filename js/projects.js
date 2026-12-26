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

  // Placeholder categories for the projects page; later editable from the admin panel.
  const PROJECT_CATEGORIES = [
    { id: 'web', label: 'Web Apps' },
    { id: 'mobile', label: 'Mobile Apps' },
    { id: 'desktop', label: 'Desktop Apps' },
    { id: 'backend', label: 'Backend & APIs' },
    { id: 'ai', label: 'AI & ML' },
  ];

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
      docs: {
        status: 'Live',
        role: 'Full-Stack',
        stack: ['HTML / CSS', 'Vanilla JS', 'Node.js', 'Express', 'MongoDB'],
        prerequisites: ['Node.js 18+', 'MongoDB (local or Atlas)', 'Gemini API Key'],
        repoUrl: 'https://github.com/mahammadanish/protfolio',
        liveUrl: 'index.html',
        overview: [
          'Answers visitor questions about skills, projects, and availability in a conversational tone.',
          'Maintains multi-turn conversation context through the Express backend API.',
          'Stores portfolio profile, services, and project entries in MongoDB for dynamic updates.',
          'Responsive drawer UI on desktop and full-screen sheet on mobile.',
        ],
        sections: [
          {
            heading: '1. Clone the repository',
            text: 'Clone the project and move into the repository folder:',
            code: 'git clone https://github.com/mahammadanish/protfolio.git\ncd protfolio',
          },
          {
            heading: '2. Install backend dependencies',
            text: 'Install the Node.js and Express server packages inside the backend directory:',
            code: 'cd backend\nnpm install',
          },
          {
            heading: '3. Configure environment variables',
            text: 'Create a .env file in backend/ with your database URI and API key:',
            code: 'PORT=5000\nMONGODB_URI=mongodb://localhost:27017/portfolio\nGEMINI_API_KEY=your_api_key_here',
          },
          {
            heading: '4. Start the server & frontend',
            text: 'Run the backend API server and serve the frontend directory locally:',
            code: '# Start backend (from /backend)\nnpm start\n\n# Serve frontend (from /frontend)\nnpx serve -l 5510',
          },
          {
            heading: '5. Project Structure',
            text: 'Overview of the main frontend and backend files in the repository:',
            code: 'protfolio/\n├── frontend/\n│   ├── index.html\n│   ├── projects.html\n│   ├── css/style.css\n│   └── js/\n│       ├── main.js\n│       ├── chat.js\n│       ├── services.js\n│       └── projects.js\n└── backend/\n    ├── index.js\n    └── src/\n        ├── controllers/\n        ├── models/\n        └── routes/',
          },
          {
            heading: '6. Chat API Endpoint',
            text: 'Send a user message and conversation history to receive a contextual reply:',
            code: 'POST /api/chat\nContent-Type: application/json\n\n{\n  "message": "What projects have you built?",\n  "history": []\n}',
          },
          {
            heading: '7. Production Deployment',
            text: 'Deploy the backend as a Node web service (e.g. Render) and host the static frontend on any CDN or static host. Update window.API_BASE in index.html to point to your live backend URL.',
            code: '# Build / health check\ncurl https://your-backend-url.onrender.com/api/health',
          },
          {
            heading: '8. Notes & Troubleshooting',
            text: 'Make sure MongoDB is running locally before starting the backend, and verify CORS allows your frontend origin when testing across different ports.',
          },
        ],
      },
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

  function bindSubToggle(li) {
    const link = li.querySelector(':scope > .roadmap-link');
    const subWrap = li.querySelector(':scope > .roadmap-sub-wrap');
    if (!link || !subWrap) return;

    link.setAttribute('aria-expanded', 'false');
    if (!link.querySelector('.roadmap-chevron')) {
      link.insertAdjacentHTML(
        'beforeend',
        '<svg class="roadmap-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
          '<path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }

    link.addEventListener('click', () => {
      const willExpand = !li.classList.contains('is-expanded');
      li.classList.toggle('is-expanded', willExpand);
      li.classList.toggle('is-collapsed', !willExpand);
      link.setAttribute('aria-expanded', String(willExpand));
      if (!willExpand) link.blur();
    });

    li.addEventListener('mouseleave', () => {
      li.classList.remove('is-collapsed');
    });
  }

  // ---------- render ----------
  const isSinglePage = Boolean(document.querySelector('.projects-single-view'));
  const projectsLi = document.querySelector('.roadmap-link[href="#projects"]')?.closest('li');
  const subWrap = projectsLi ? el('div', 'roadmap-sub-wrap') : null;
  const subList = projectsLi ? el('ul', 'roadmap-sub') : null;
  if (subList) subList.setAttribute('aria-label', 'Projects list');

  function buildDocs(docs) {
    const wrap = el('div', 'project-docs');

    if (docs.stack?.length || docs.repoUrl || docs.liveUrl || docs.status || docs.role) {
      const meta = el('div', 'doc-meta');
      const left = el('div', 'doc-meta-left');
      if (docs.status || docs.role) {
        const infoLine = el('p', 'doc-facts');
        infoLine.textContent = [docs.status, docs.role].filter(Boolean).join(' · ');
        left.appendChild(infoLine);
      }
      if (docs.stack?.length) {
        const tags = el('div', 'doc-tags');
        docs.stack.forEach((t) => tags.appendChild(el('span', 'doc-tag', t)));
        left.appendChild(tags);
      }
      meta.appendChild(left);
      if (docs.repoUrl || docs.liveUrl) {
        const links = el('div', 'doc-links');
        if (docs.repoUrl) {
          const a = el('a', 'doc-link', 'Repository ↗');
          a.href = docs.repoUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          links.appendChild(a);
        }
        if (docs.liveUrl) {
          const a = el('a', 'doc-link', 'Live Demo ↗');
          a.href = docs.liveUrl;
          links.appendChild(a);
        }
        meta.appendChild(links);
      }
      wrap.appendChild(meta);
    }

    if (docs.prerequisites?.length) {
      const block = el('section', 'doc-block');
      block.appendChild(el('h4', 'doc-heading', 'Prerequisites'));
      const line = el('p', 'doc-step-text', docs.prerequisites.join(' · '));
      block.appendChild(line);
      wrap.appendChild(block);
    }

    if (docs.overview?.length) {
      const block = el('section', 'doc-block');
      block.appendChild(el('h4', 'doc-heading', 'Key Features'));
      const ul = el('ul', 'doc-list');
      docs.overview.forEach((item) => ul.appendChild(el('li', null, item)));
      block.appendChild(ul);
      wrap.appendChild(block);
    }

    if (docs.sections?.length) {
      const block = el('section', 'doc-block');
      block.appendChild(el('h4', 'doc-heading', 'Installation & Setup'));
      docs.sections.forEach((sec) => {
        const step = el('div', 'doc-step');
        if (sec.heading) step.appendChild(el('h5', 'doc-step-title', sec.heading));
        if (sec.text) step.appendChild(el('p', 'doc-step-text', sec.text));
        if (sec.code) {
          const box = el('div', 'doc-code-box');
          const copyBtn = el('button', 'doc-copy', 'Copy');
          copyBtn.type = 'button';
          copyBtn.addEventListener('click', () => {
            navigator.clipboard?.writeText(sec.code).then(() => {
              copyBtn.textContent = 'Copied';
              setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
            });
          });
          const pre = el('pre', 'doc-code');
          pre.textContent = sec.code;
          box.append(copyBtn, pre);
          step.appendChild(box);
        }
        block.appendChild(step);
      });
      wrap.appendChild(block);
    }

    return wrap;
  }

  PROJECTS.forEach((p, i) => {
    const article = el('article', 'project project--' + p.category);
    article.id = 'project-' + (i + 1);
    const info = el('div', 'project-info');
    const head = el('header', 'project-head');
    if (!isSinglePage) {
      const num = el('span', 'project-num', roman(i + 1) + '.');
      num.setAttribute('aria-hidden', 'true');
      head.append(num);
    }
    head.append(el('h3', 'project-name', p.title));
    const desc = el(
      'p',
      'project-desc',
      isSinglePage ? p.description : p.description.replace(/\.$/, '') + '... '
    );
    if (!isSinglePage) {
      const more = el('a', 'project-more');
      more.href = 'projects.html#' + article.id;
      more.append(el('span', 'project-more-text', 'See full details'));
      more.insertAdjacentHTML(
        'beforeend',
        '<svg class="project-more-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
          '<path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
      desc.append(more);
    }
    info.append(head, desc);
    const visual = (visuals[p.category] || visuals.web)(p);
    visual.setAttribute('aria-hidden', 'true');
    article.append(info, visual);
    if (isSinglePage) {
      if (p.docs) article.appendChild(buildDocs(p.docs));
      const pager = el('nav', 'doc-pager');
      pager.setAttribute('aria-label', 'Project navigation');
      const prev = PROJECTS[i - 1];
      const next = PROJECTS[i + 1];
      if (prev) {
        const a = el('a', 'doc-pager-link', '← ' + prev.title);
        a.href = '#project-' + i;
        pager.appendChild(a);
      } else {
        pager.appendChild(el('span'));
      }
      if (next) {
        const a = el('a', 'doc-pager-link', next.title + ' →');
        a.href = '#project-' + (i + 2);
        pager.appendChild(a);
      }
      article.appendChild(pager);
    }
    list.appendChild(article);

    if (subList) {
      const subItem = document.createElement('li');
      const subLink = el('a', 'roadmap-sub-link');
      subLink.href = '#' + article.id;
      subLink.append(
        el('span', 'roadmap-sub-num', roman(i + 1) + '.'),
        el('span', 'roadmap-sub-title', p.title)
      );
      subItem.appendChild(subLink);
      subList.appendChild(subItem);
    }
  });

  if (projectsLi && subWrap && subList) {
    subWrap.appendChild(subList);
    projectsLi.appendChild(subWrap);
    bindSubToggle(projectsLi);
  }

  // On projects.html, populate the left-side category roadmap with hover-to-expand projects.
  const categoryList = document.querySelector('#categoryRoadmap > ol');
  if (categoryList) {
    const catLinks = [];

    PROJECT_CATEGORIES.forEach((cat, idx) => {
      const matches = PROJECTS
        .map((p, i) => ({ project: p, id: 'project-' + (i + 1), index: i }))
        .filter((item) => item.project.category === cat.id);

      const li = document.createElement('li');
      const link = el('a', 'roadmap-link' + (idx === 0 ? ' is-active' : ''));
      link.href = matches.length ? '#' + matches[0].id : '#projectList';
      link.dataset.category = cat.id;
      link.append(el('span', 'roadmap-label', cat.label));
      li.appendChild(link);
      catLinks.push(link);

      if (matches.length) {
        const wrap = el('div', 'roadmap-sub-wrap');
        const sub = el('ul', 'roadmap-sub');
        sub.setAttribute('aria-label', cat.label + ' projects');
        matches.forEach((item) => {
          const subLi = document.createElement('li');
          const subA = el('a', 'roadmap-sub-link');
          subA.href = '#' + item.id;
          subA.append(el('span', 'roadmap-sub-title', item.project.title));
          subLi.appendChild(subA);
          sub.appendChild(subLi);
        });
        wrap.appendChild(sub);
        li.appendChild(wrap);
        bindSubToggle(li);
      }

      categoryList.appendChild(li);
    });

    // Single-project full-page view: show one project at a time, starting with the first.
    const articles = Array.from(list.querySelectorAll('.project'));
    const subLinks = Array.from(categoryList.querySelectorAll('.roadmap-sub-link'));

    function showProject(id) {
      const target = articles.find((a) => a.id === id) || articles[0];
      if (!target) return;

      articles.forEach((a) => a.classList.toggle('is-active', a === target));
      subLinks.forEach((s) => {
        const active = s.getAttribute('href') === '#' + target.id;
        s.classList.toggle('is-active', active);
      });

      const activeCat = PROJECT_CATEGORIES.find((c) => target.classList.contains('project--' + c.id));
      if (activeCat) {
        catLinks.forEach((l) => {
          const isCurrent = l.dataset.category === activeCat.id;
          const parentLi = l.closest('li');
          l.classList.toggle('is-active', isCurrent);
          if (isCurrent) {
            l.setAttribute('aria-current', 'true');
            if (parentLi && parentLi.querySelector(':scope > .roadmap-sub-wrap')) {
              parentLi.classList.add('is-expanded');
              parentLi.classList.remove('is-collapsed');
              l.setAttribute('aria-expanded', 'true');
            }
          } else {
            l.removeAttribute('aria-current');
            if (parentLi && parentLi.querySelector(':scope > .roadmap-sub-wrap')) {
              parentLi.classList.remove('is-expanded');
              l.setAttribute('aria-expanded', 'false');
            }
          }
        });
      }
    }

    categoryList.addEventListener('click', (e) => {
      const link = e.target.closest('.roadmap-link, .roadmap-sub-link');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#project-')) return;
      e.preventDefault();
      if (link.classList.contains('roadmap-link') && link.classList.contains('is-active')) {
        return;
      }
      const targetId = href.slice(1);
      showProject(targetId);
      history.replaceState(null, '', '#' + targetId);
    });

    list.addEventListener('click', (e) => {
      const link = e.target.closest('.doc-pager-link');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#project-')) return;
      e.preventDefault();
      const targetId = href.slice(1);
      showProject(targetId);
      history.replaceState(null, '', '#' + targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('hashchange', () => {
      if (location.hash.startsWith('#project-')) {
        showProject(location.hash.slice(1));
      }
    });

    const initialId = location.hash.startsWith('#project-')
      ? location.hash.slice(1)
      : (articles[0] ? articles[0].id : '');
    if (initialId) showProject(initialId);
  }
})();
