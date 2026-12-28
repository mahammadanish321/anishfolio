// Site content: every editable text, image and list on the website.
// The admin panel (admin.html) edits this and saves it to the backend
// (GET/PUT /api/content). Pages wait for `window.whenContent`, which gives the
// saved content merged over these defaults, so the site still works if the
// backend is offline.
(function () {
  const DEFAULT_CONTENT = {
    // Order, titles and visibility of the home page sections.
    // type: intro | experience | projects | vlog | blog | achievements | custom
    sections: [
      { id: 'home', type: 'intro', title: 'Intro', visible: true },
      { id: 'experience', type: 'experience', title: 'Experience', visible: true },
      { id: 'projects', type: 'projects', title: 'Projects', visible: true },
      { id: 'vlog', type: 'vlog', title: 'Vlog', visible: true },
      { id: 'blog', type: 'blog', title: 'Blog', visible: true },
      { id: 'achievements', type: 'achievements', title: 'Achievements', visible: true },
    ],

    intro: {
      // [words](u) are underlined.
      text:
        "Hi, I'm Anish — a B.Tech student at Gargi Memorial Institute of Technology with a passion for " +
        '[full-stack development](u) and [artificial intelligence](u). I enjoy [building projects](u) for fun, ' +
        'turning creative ideas into practical solutions while learning through hands-on development. ' +
        'My goal is to create [impactful technology](u) that makes everyday life simpler and more accessible.',
      photo: 'assets/avatar.jpg',
    },

    resume: {
      url: 'assets/Document/Resume.pdf',   // PDF shown in the chat and the download button
    },

    // Toolbar social links (edit in admin → Intro). Empty = button hidden.
    links: {
      linkedin: 'https://linkedin.com',
      x: 'https://x.com',
      github: 'https://github.com/mahammadanish',
    },

    // Add jobs / internships from the admin panel (section hides while empty).
    experience: [],

    projectCategories: [
      {
        "id": "web",
        "label": "Web Apps"
      },
      {
        "id": "desktop",
        "label": "Desktop Apps"
      },
      {
        "id": "ai",
        "label": "AI / ML"
      },
      {
        "id": "backend",
        "label": "Backend & APIs"
      }
    ],

    // From the projects saved in the database.
    projects: [
      {
        "category": "web",
        "title": "Shift",
        "description": "Shift is a powerful AI-driven image manipulation tool designed to fix perspective issues, correct lens distortion, and adjust camera angles long after the photo has been taken. Whether it's a \"Dutch angle\" selfie or a wide-angle shot that stretches faces, Shift allows you to reconstruct scene geometry and reframe your reality.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771059668/anishfolio/projects/fntvytdlvomh7ygnxy5r.png",
        "mobileImage": "",
        "docs": {
          "status": "In progress",
          "role": "Sep 2025 – Jan 2026",
          "stack": [
            "HTML5",
            "CSS3",
            "ES6+",
            "Node.js",
            "Cloudinary",
            "PaymentGateway",
            "OAuth"
          ],
          "liveUrl": "https://shift.mahammadanish.me",
          "overview": [
            "Post-Capture Camera Movement: Adjust Pitch, Yaw, and Roll to change the perspective of an existing image.",
            "Geometric Reconstruction: Automatically levels horizons and fixes perspective distortions without aggressive cropping.",
            "Lens Distortion Correction: Fixes the \"stretch\" effect on faces caused by wide-angle lenses.",
            "Real-time Interactive Editor",
            "User Account System"
          ]
        }
      },
      {
        "category": "web",
        "title": "Soon",
        "description": "Soon is a high-performance, full-stack ecosystem designed to eliminate the chaos of the modern job hunt. Moving beyond a simple tracker, Soon leverages AI to streamline every stage of the application lifecycle—from initial discovery to final offer. Built with a focus on speed, precision, and user experience, it serves as a central \"command center\" for career growth.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1775786387/anishfolio/projects/usthikkvcbgxnsuaxa7w.jpg",
        "mobileImage": "",
        "docs": {
          "status": "In progress",
          "role": "Apr 2026 – Jan 2026",
          "stack": [
            "react",
            "typeScript",
            "mongoDB",
            "nodeJS",
            "OAuth",
            "Gemini API",
            "OpenAI API",
            "cloudnary",
            "JTW",
            "gmail integration"
          ],
          "liveUrl": "https://soon.mahammadanish.me"
        }
      },
      {
        "category": "desktop",
        "title": "Tuchy",
        "description": "Anyone who's used a touchscreen laptop knows the problem: you're cleaning the screen, using a stylus, or just resting your hand near the display, and suddenly the cursor is jumping around on its own. Windows doesn't offer a quick way to turn touch input off and back on again — so Tuchy was built to solve exactly that.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1783104763/anishfolio/projects/hnnl2f5w3n5xyswvwjnz.jpg",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Jul 2026",
          "repoUrl": "https://github.com/mahammadanish321/tuchy"
        }
      },
      {
        "category": "web",
        "title": "remo",
        "description": "Most remote-control apps for a computer either lag over the network, require a cloud account, or feel like a stripped-down mouse pad and nothing more. Remo was built to be something more complete: a phone-to-desktop remote that runs entirely over the local Wi-Fi network, with no internet dependency and no noticeable delay.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1783327799/anishfolio/projects/s6vkyuoolbabsiuzt0q5.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Jul 2026",
          "repoUrl": "https://github.com/mahammadanish321/remo"
        }
      },
      {
        "category": "web",
        "title": "Vesso", "showOnHome": false,
        "description": "Vesso reimagines productivity with a clean, user-centric interface. Whether you are managing personal to-dos or planning a project, Vesso offers a seamless experience to keep you on track. Built with performance and simplicity in mind, it works flawlessly across all your devices.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771060719/anishfolio/projects/wri30zxbvcv9ly6eciia.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Jun 2025 – Sep 2025",
          "stack": [
            "HTML5",
            "CSS3",
            "JavaScript",
            "Nodejs",
            "Vercel",
            "Render",
            "MongoDB",
            "cloudinary",
            "JWT"
          ],
          "liveUrl": "https://vesso.mahammadanish.me",
          "overview": [
            "Secure Auth: Robust user registration and login system to keep your data safe.",
            "Smart CRUD: Create, Read, Update, and Delete tasks with instant UI updates.",
            "Recycle Bin: Never lose a task by accident. Recover deleted tasks from the bin.",
            "Responsive: Optimized for Desktop, Tablet, and Mobile experiences.",
            "Fast & Fluid: Built with vanilla JavaScript for maximum performance and zero bloat."
          ]
        }
      },
      {
        "category": "web",
        "title": "Moviestra", "showOnHome": false,
        "description": "Moviestra is an online movie information portal that allows users to search for movies and view live details such as ratings, release date, plot summary, and posters — all fetched in real time from the OMDb API. and it's a group project  for a \"HTML CSS JS and BootStrap\" course with my Friends \"Ranjit Bhandary\" and \"Sanjana Jana\"",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771086120/anishfolio/projects/apmtcnqudsmo0swgfo9d.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "May 2025 – Jun 2025",
          "stack": [
            "3rd party API",
            "API request",
            "Dynamic content render",
            "Inner HTML"
          ],
          "liveUrl": "https://moviestra.mahammadanish.me",
          "overview": [
            "Search Movies Instantly – Type a movie title in the search bar to get instant results.",
            "Movie Details – View detailed information such as title, year, genre, cast, director, and plot.",
            "Ratings – Displays IMDb ratings fetched directly from the OMDb API.",
            "Trailer Link – Includes a YouTube trailer link (if available or added manually).",
            "Responsive Design – Works seamlessly on desktops, tablets, and mobile devices."
          ]
        }
      },
      {
        "category": "web",
        "title": "SacchaBazaar", "showOnHome": false,
        "description": "SachaBazaar is an Indian agri-tech platform that directly connects Farmers, Aggregators, and Customers. Our goal is to remove unfair middlemen, ensure fair pricing, and create a transparent supply chain with the power of Blockchain technology.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771094031/anishfolio/projects/qgskm6fvmofzims1akki.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Apr 2025 – May 2025",
          "stack": [
            "ReactJs"
          ],
          "liveUrl": "https://scha-bazaar.vercel.app/get-started",
          "overview": [
            "Farmer Empowerment",
            "Customer Benefits",
            "Transparency with QR Tracking",
            "Blockchain Integration (Future-ready)",
            "Multi-language Support"
          ]
        }
      },
      {
        "category": "web",
        "title": "M.O.N.D.A.Y", "showOnHome": false,
        "description": "M.O.N.D.A.Y is an AI-powered conversational assistant designed to create a more natural and immersive human–computer interaction experience. The system integrates advanced dialogue intelligence, voice processing, and a real-time 3D talking avatar into a unified modular framework.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771839507/anishfolio/projects/spmtip91hsnxjjn01b3h.jpg",
        "mobileImage": "",
        "docs": {
          "status": "In progress",
          "role": "Jan 2026",
          "liveUrl": "https://anishfolio.vercel.app"
        }
      },
      {
        "category": "web",
        "title": "AI Billboard Detection", "showOnHome": false,
        "description": "A sophisticated web platform developed as a collaborative group project by Anish and Ranjit Bhandary. This system is designed to automate the regulation of outdoor advertising by leveraging advanced computer vision and artificial intelligence to monitor billboard content in real-time.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771094175/anishfolio/projects/tnbhbmtfkj8p8ohrjzsd.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Feb 2025 – Apr 2025",
          "stack": [
            "Google Gemini 1.5 Flash API",
            "PyTesseract",
            "Pillow",
            "Django REST",
            "Django 5.2",
            "HTML5",
            "CSS3",
            "JavaScript"
          ],
          "liveUrl": "https://ai-billboard-detection.vercel.app/home/"
        }
      },
      {
        "category": "web",
        "title": "OneSync", "showOnHome": false,
        "description": "OneSync is a student and class management system, built for the ByteStorm hackathon. ONESYNC is a centralized student and class management system developed to simplify daily academic coordination between students and teachers.",
        "desktopImage": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771094457/anishfolio/projects/xbcplglxzbyttmqd2jhd.png",
        "mobileImage": "",
        "docs": {
          "status": "Completed",
          "role": "Oct 2024 – Dec 2024",
          "stack": [
            "html",
            "css",
            "js"
          ],
          "liveUrl": "https://onesync-jet.vercel.app/"
        }
      }
    ],

    // Add vlogs from the admin panel (section hides while empty).
    vlogs: [],

    // Blog body = blocks in reading order:
    //   { type: 'text', text }  |  { type: 'image', image, caption }  |  { type: 'images', images: [] }
    blogs: [],

    achievements: [
      {
        "title": "First Runner-up (2nd place)",
        "description": "Receiving the first runner-up certificate.",
        "eventDate": "2025-09-10",
        "imageUrl": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771060485/anishfolio/achievements/l6kuct9bvrwlao67puxo.jpg"
      },
      {
        "title": "My team CodeKnight at SIH",
        "description": "Competing with my team CodeKnight at Smart India Hackathon.",
        "eventDate": "2025-09-10",
        "imageUrl": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771059934/anishfolio/achievements/lfoiifdfenhw40qofsxm.jpg"
      },
      {
        "title": "Showcasing our prototype",
        "description": "Presenting our working prototype.",
        "eventDate": "2025-09-09",
        "imageUrl": "https://res.cloudinary.com/dmi7vzu8w/image/upload/v1771060432/anishfolio/achievements/wxq6hhjggltbvxf0ckz7.jpg"
      }
    ],
  };

  window.DEFAULT_CONTENT = DEFAULT_CONTENT;

  // Saved content replaces whole top-level keys (sections, intro, blogs, ...).
  function merge(saved) {
    const out = JSON.parse(JSON.stringify(DEFAULT_CONTENT));
    if (saved && typeof saved === 'object') {
      Object.keys(saved).forEach((k) => { if (saved[k] != null) out[k] = saved[k]; });
    }
    return out;
  }

  // First visit in this tab: the free backend may be asleep (~30-60s to wake), so wait
  // longer and show the "thinking" loader. Later pages in the same visit wait briefly.
  let FIRST = true;
  try { FIRST = !sessionStorage.getItem('siteSeen'); } catch (e) { /* ignore */ }
  const isBot = /bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent || '') || navigator.webdriver;
  // People: keep the loader up until the server answers (it may be waking up),
  // retrying, for up to 2 minutes. Crawlers don't wait for a sleeping server.
  const WAIT_MS = isBot ? 4000 : 120000;
  const TRY_MS = isBot ? 4000 : 25000;   // one request; then retry

  function fetchOnce() {
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), TRY_MS);
    return fetch(window.API_BASE + '/api/content', Object.assign({ cache: 'no-store' }, ctrl ? { signal: ctrl.signal } : {}))
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => (res && res.data) || null)
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }
  // Keep trying until the real content arrives (or WAIT_MS runs out).
  function fetchSaved() {
    if (!window.API_BASE || !window.fetch) return Promise.resolve(null);
    const until = Date.now() + WAIT_MS;
    const attempt = () => fetchOnce().then((d) => {
      if (d || isBot || Date.now() + 2000 > until) return d;
      return new Promise((r) => setTimeout(r, 2000)).then(attempt);
    });
    return attempt();
  }

  // Dev mode (localhost only): show what the admin panel saved in this browser.
  function devSaved() {
    return null;   // dev override off: the site always shows the real saved content
    // eslint-disable-next-line no-unreachable
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return null;
    try { return JSON.parse(localStorage.getItem('devContent') || 'null'); } catch (e) { return null; }
  }

  // Point the toolbar's LinkedIn / X / GitHub buttons at the saved links.
  // A profile link counts only if it has a path (bare "https://x.com" is a placeholder).
  window.isRealLink = function (url, key) {
    const v = String(url || '').trim();
    if (key === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    if (key === 'website' || key === 'custom') return /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(v);
    try { const u = new URL(v); return /^https?:$/.test(u.protocol) && u.pathname.replace(/\/+$/, '').length > 0; } catch (e) { return false; }
  };

  function applyLinks(links) {
    const map = { linkedin: 'LinkedIn', x: 'X', github: 'GitHub' };
    const run = () => Object.keys(map).forEach((k) => {
      document.querySelectorAll('a.tool-btn[title="' + map[k] + '"]').forEach((a) => {
        const url = String(links[k] || '').trim();
        if (window.isRealLink(url, k)) { a.href = url; a.hidden = false; } else { a.hidden = true; }
      });
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }

  // Profile page: every link saved in admin → Links.
  const LINK_NAMES = { linkedin: 'LinkedIn', x: 'X (Twitter)', github: 'GitHub', instagram: 'Instagram', youtube: 'YouTube',
    facebook: 'Facebook', leetcode: 'LeetCode', medium: 'Medium', devto: 'Dev.to', discord: 'Discord', telegram: 'Telegram',
    website: 'Website', email: 'Email' };
  // Profile page: summary, skills, focus and extra HTML from admin → Intro.
  function profileMain(P) {
    if (!P || !document.getElementById('profileSummary')) return;
    const htmlMode = P.mode === 'html' || (!P.mode && P.html);
    ['profileSummary', 'profileSkills', 'profileFocus'].forEach((id) => { document.getElementById(id).style.display = (htmlMode && P.html) ? 'none' : ''; });
    const box0 = document.getElementById('profileHtml');
    box0.innerHTML = '';
    if (htmlMode) { if (P.html) box0.appendChild(window.siteUtil.htmlBlock(P.html, 'doc-block')); return; }
    const sum = document.getElementById('profileSummary');
    if (P.summary) sum.textContent = P.summary;
    const sk = document.getElementById('profileSkills');
    if (Array.isArray(P.skills) && P.skills.length) {
      const tags = sk.querySelector('.doc-tags'); tags.innerHTML = '';
      P.skills.forEach((t) => { const s = document.createElement('span'); s.className = 'doc-tag'; s.textContent = t; tags.appendChild(s); });
    }
    const fo = document.getElementById('profileFocus');
    if (Array.isArray(P.focus) && P.focus.length) {
      const ul = fo.querySelector('ul'); ul.innerHTML = '';
      P.focus.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    }
  }

  function profileLinks(links) {
    const run = () => {
      const box = document.getElementById('profileLinks');
      if (!box) return;
      const wrap = box.querySelector('.doc-links');
      wrap.innerHTML = '';
      const items = Object.keys(LINK_NAMES).map((k) => [LINK_NAMES[k], String(links[k] || '').trim(), k])
        .concat((Array.isArray(links.custom) ? links.custom : []).map((c) => [String(c.label || '').trim(), String(c.url || '').trim(), 'custom']));
      items.forEach(([label, url, k]) => {
        if (!label || !url) return;
        let href = url;
        if (!window.isRealLink(url, k)) return;
        if (k === 'email') href = 'mailto:' + url;
        const a = document.createElement('a');
        a.className = 'doc-link';
        a.href = href;
        if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        a.textContent = label + ' ↗';
        wrap.appendChild(a);
      });
      box.hidden = !wrap.children.length;
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }

  // Active resume (picked in the admin panel). Falls back to the bundled PDF.
  function resumeFromApi() {
    if (!window.API_BASE || !window.fetch) return Promise.resolve(null);
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), TRY_MS);
    return fetch(window.API_BASE + '/api/resume?json=true', ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.ok ? window.API_BASE + '/api/resume' : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  const dev = devSaved();
  const resumeP = resumeFromApi();
  window.whenContent = (dev ? Promise.resolve(dev) : fetchSaved())
    .then((saved) => Promise.race([resumeP, new Promise((r) => setTimeout(() => r(null), 3000))]).then((res) => [saved, res]))
    .then(([saved, apiResume]) => {
      const site = merge(saved);
      // Draft projects live only in the admin panel.
      if (Array.isArray(site.projects)) site.projects = site.projects.filter((p) => p && !p.draft);
      applyLinks(site.links || {});
      profileLinks(site.links || {});
      profileMain(site.profile);
      if (apiResume) {
        site.resume = { url: apiResume, download: apiResume + '?download=1' };
        document.querySelectorAll('a[href$="Resume.pdf"]').forEach((a) => { a.href = site.resume.download; });
      }
      return site;
    });

  // Page stays invisible (html.content-loading) until the saved content has been
  // applied, so hidden sections/projects never flash. Safety net: show after 4s anyway.
  // ---------- first-load "thinking" loader + word-by-word reveal ----------
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let loader = null;
  let revealed = false;

  function showLoader() {
    const main = document.querySelector('main');
    if (!main || !document.documentElement.classList.contains('content-loading')) return;
    loader = document.createElement('div');
    loader.className = 'site-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.innerHTML =
      '<div class="sl-head">' +
        '<span class="sl-avatar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><img src="assets/avatar.jpg" alt="">' +
          '<svg class="sl-progress" viewBox="0 0 100 100" aria-hidden="true"><circle class="sl-track" cx="50" cy="50" r="46"/><circle class="sl-arc" cx="50" cy="50" r="46" pathLength="100"/></svg></span>' +
        '<span class="sl-id"><span class="sl-name">Mahammad Anish</span><span class="sl-state"><span class="sl-pulse"></span>preparing the page</span></span>' +
      '</div>' +
      '<p class="sl-line"><span class="sl-text"></span><span class="sl-caret"></span></p>' +
      '<div class="sl-skel" aria-hidden="true"><span></span><span></span><span></span></div>';
    main.parentNode.insertBefore(loader, main);
    // Progress bar: a sleeping server takes ~30-50s, so it eases toward 95%
    // over that time and jumps to 100% the moment the content arrives.
    const bar = loader.querySelector('.sl-avatar');
    const arc = loader.querySelector('.sl-arc');
    const t0 = performance.now();
    (function tick() {
      if (!loader || loader.classList.contains('is-done')) return;
      const sec = (performance.now() - t0) / 1000;
      const pct = 95 * (1 - Math.exp(-sec / 16));
      arc.style.strokeDashoffset = (100 - pct).toFixed(1);
      bar.setAttribute('aria-valuenow', String(Math.round(pct)));
      requestAnimationFrame(tick);
    })();
    const out = loader.querySelector('.sl-text');
    const state = loader.querySelector('.sl-state');
    // Types each line out like a chat model streaming its answer.
    let typing = 0;
    function type(line) {
      const id = ++typing;
      let i = 0;
      out.textContent = '';
      (function next() {
        if (id !== typing || !loader) return;
        out.textContent = line.slice(0, ++i);
        if (i < line.length) setTimeout(next, 22 + Math.random() * 30);
      })();
    }
    const lines = [
      [0, 'Hi! Give me a second to pull everything together…'],
      [3500, 'Waking up my server. It runs on a free plan, so it naps when nobody visits.'],
      [11000, 'Nearly there. Fetching my latest projects and achievements…'],
      [20000, 'Thanks for your patience, it won’t be long now.'],
      [40000, 'Still waking up. Free servers can take up to a minute, almost there…'],
    ];
    lines.forEach(([ms, t]) => setTimeout(() => { if (loader) type(t); }, ms));
    setTimeout(() => { if (loader) state.lastChild.textContent = 'waking up the server'; }, 3500);
  }

  // Write the page out word by word, like a chat model streaming its answer.
  function streamIn(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() && !n.parentElement.closest('script,style,svg,.terminal-body,iframe'))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    const items = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      items.push({ node, words: node.nodeValue.split(/(\s+)/), i: 0 });
      node.nodeValue = '';
    }
    const total = items.reduce((n, it) => n + it.words.length, 0);
    if (!total) return;
    root.classList.add('is-streaming');
    const duration = Math.min(2600, Math.max(900, total * 4));   // whole page in ~1-2.6s
    const start = performance.now();
    let done = 0;
    let idx = 0;
    function frame(now) {
      const target = Math.min(total, Math.ceil(((now - start) / duration) * total));
      while (done < target && idx < items.length) {
        const it = items[idx];
        it.node.nodeValue += it.words[it.i++];
        done++;
        if (it.i >= it.words.length) idx++;
      }
      if (done < total) requestAnimationFrame(frame);
      else root.classList.remove('is-streaming');
    }
    requestAnimationFrame(frame);
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    if (loader) {
      // finish the bar, then fade the card away while the page streams in
      const l = loader;
      loader = null;
      l.classList.add('is-done');
      l.querySelector('.sl-arc').style.strokeDashoffset = '0';
      setTimeout(() => l.classList.add('is-leaving'), 250);
      setTimeout(() => l.remove(), 600);
    }
    document.documentElement.classList.remove('content-loading');
    const main = document.querySelector('main');
    if (FIRST && main && !reduceMotion && !isBot) streamIn(main);
    try { sessionStorage.setItem('siteSeen', '1'); } catch (e) { /* ignore */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showLoader); else showLoader();
  window.whenContent.then(() => setTimeout(reveal, 0), reveal);
  setTimeout(reveal, WAIT_MS + 3000);   // safety net

  // ---------- shared helpers for pages ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Cloudinary photos: ask for a size that fits the screen, in WebP/AVIF, compressed.
  // (e.g. a 4 MB upload becomes ~80 KB on a phone). Other URLs are left as they are.
  function fitImg(url, width) {
    if (typeof url !== 'string' || !/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)) return url;
    if (/\/upload\/[^/]*(w_|q_|f_)/.test(url)) return url;   // already transformed
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(Math.min(width || 1200, 1600) * dpr / 100) * 100;
    return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_limit,w_' + w + '/');
  }
  window.fitImg = fitImg;
  function imageBox(src, className) {
    const box = el('div', className);
    if (src) {
      const img = document.createElement('img');
      img.src = fitImg(src, 900);
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = '';
      img.loading = 'lazy';
      box.appendChild(img);
    }
    return box;
  }

  // YouTube / Vimeo / Loom links become a player; .mp4/.webm play directly.
  function videoEmbed(url) {
    url = String(url || '').trim();
    if (!/^https:\/\//i.test(url)) return null;
    let m, src = '';
    if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/))) src = 'https://www.youtube-nocookie.com/embed/' + m[1];
    else if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) src = 'https://player.vimeo.com/video/' + m[1];
    else if ((m = url.match(/loom\.com\/(?:share|embed)\/([\w]+)/))) src = 'https://www.loom.com/embed/' + m[1];
    if (src) {
      const box = el('div', 'video-frame');
      const f = document.createElement('iframe');
      f.src = src; f.loading = 'lazy'; f.title = 'Video';
      f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      box.appendChild(f);
      return box;
    }
    if (/\.(mp4|webm|mov)(\?|#|$)/i.test(url) || /res\.cloudinary\.com\/[^/]+\/video\//.test(url)) {
      const v = document.createElement('video');
      v.src = url; v.controls = true; v.preload = 'metadata'; v.playsInline = true;
      v.className = 'block-video-file';
      return v;
    }
    return null;
  }

  // Text + image blocks (blog posts and custom sections), in reading order.
  function renderBlocks(blocks, container) {
    (blocks || []).forEach((b) => {
      if (typeof b === 'string') b = { type: 'text', text: b };
      if (!b) return;
      const type = b.type || (b.images ? 'images' : 'image' in b ? 'image' : 'text');
      if (type === 'heading') {
        if (b.text) container.appendChild(el('h3', 'block-heading', b.text));
      } else if (type === 'text') {
        String(b.text || '').split(/\n{2,}/).forEach((p) => { if (p.trim()) container.appendChild(el('p', null, p.trim())); });
      } else if (type === 'images') {
        const row = el('div', 'blog-post-gallery');
        (b.images || []).forEach((src) => row.appendChild(imageBox(src, 'blog-post-photo')));
        container.appendChild(row);
      } else if (type === 'html') {
        if (String(b.html || '').trim()) container.appendChild(htmlBlock(b.html, 'block-html'));
      } else if (type === 'video') {
        const v = videoEmbed(b.url);
        if (v) {
          const fig = el('figure', 'blog-post-figure block-video');
          fig.appendChild(v);
          if (b.caption) fig.appendChild(el('figcaption', null, b.caption));
          container.appendChild(fig);
        }
      } else if (type === 'quote') {
        if (b.text) container.appendChild(el('blockquote', 'block-quote', b.text));
      } else if (type === 'link') {
        if (/^https?:\/\//i.test(String(b.url || ''))) {
          const a = el('a', 'block-link', b.label || b.url);
          a.href = b.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          container.appendChild(a);
        }
      } else if (type === 'image') {
        const fig = el('figure', 'blog-post-figure');
        fig.appendChild(imageBox(b.image, 'blog-post-photo'));
        if (b.caption) fig.appendChild(el('figcaption', null, b.caption));
        container.appendChild(fig);
      }
    });
  }

  // Admin-written HTML, cleaned: no scripts, frames, forms or event handlers.
  function safeHTML(html) {
    const doc = new DOMParser().parseFromString('<div>' + String(html || '') + '</div>', 'text/html');
    doc.querySelectorAll('script,iframe,object,embed,link,meta,base,form,input,button,textarea,select,frame,frameset,noscript,template').forEach((n) => n.remove());
    doc.querySelectorAll('*').forEach((n) => {
      [...n.attributes].forEach((a) => {
        const name = a.name.toLowerCase();
        const val = a.value.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
        if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction') n.removeAttribute(a.name);
        else if (/^(href|src|xlink:href|action|poster|background)$/.test(name) && /^(javascript|vbscript|data:text)/.test(val)) n.removeAttribute(a.name);
        else if (name === 'style' && /expression|javascript:|url\(\s*['"]?\s*javascript/i.test(a.value)) n.removeAttribute(a.name);
      });
      if (n.tagName === 'A' && n.getAttribute('href')) { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
    });
    const frag = document.createDocumentFragment();
    [...doc.body.firstChild.childNodes].forEach((c) => frag.appendChild(document.importNode(c, true)));
    return frag;
  }
  function htmlBlock(html, className) {
    if (/<(!doctype|html|head|body|style)\b/i.test(String(html || ''))) return htmlFrame(html, className);
    const box = document.createElement('div');
    box.className = 'custom-html ' + (className || '');
    box.appendChild(safeHTML(html));
    return box;
  }

  // Whole HTML page: shown in a sandboxed frame (no scripts) that grows to fit.
  function htmlFrame(html, className) {
    const f = document.createElement('iframe');
    f.className = 'custom-html-frame ' + (className || '');
    f.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    f.setAttribute('title', 'Profile');
    f.setAttribute('loading', 'lazy');
    const clean = String(html).replace(/<script[\s\S]*?<\/script>/gi, '');
    f.srcdoc = clean.replace(/<head([^>]*)>/i, '<head$1><base target="_blank">') + (/<head/i.test(clean) ? '' : '<base target="_blank">');
    const fit = () => { try { const d = f.contentDocument; if (d && d.documentElement) f.style.height = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0) + 'px'; } catch (e) { /* ignore */ } };
    f.addEventListener('load', () => {
      fit();
      try { new ResizeObserver(fit).observe(f.contentDocument.documentElement); } catch (e) { /* ignore */ }
      [300, 1000, 2500].forEach((t) => setTimeout(fit, t));
    });
    return f;
  }

  window.siteUtil = { el, imageBox, renderBlocks, safeHTML, htmlBlock, fitImg };
})();
