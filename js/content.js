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
        "title": "Vesso",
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
        "title": "Moviestra",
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
        "title": "SacchaBazaar",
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
        "title": "M.O.N.D.A.Y",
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
        "title": "AI Billboard Detection",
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
        "title": "OneSync",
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

  function fetchSaved() {
    if (!window.API_BASE || !window.fetch) return Promise.resolve(null);
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 2500);   // never block the page for long
    return fetch(window.API_BASE + '/api/content', ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => (res && res.data) || null)
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  // Dev mode (localhost only): show what the admin panel saved in this browser.
  function devSaved() {
    return null;   // dev override off: the site always shows the real saved content
    // eslint-disable-next-line no-unreachable
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) return null;
    try { return JSON.parse(localStorage.getItem('devContent') || 'null'); } catch (e) { return null; }
  }

  // Point the toolbar's LinkedIn / X / GitHub buttons at the saved links.
  function applyLinks(links) {
    const map = { linkedin: 'LinkedIn', x: 'X', github: 'GitHub' };
    const run = () => Object.keys(map).forEach((k) => {
      document.querySelectorAll('a.tool-btn[title="' + map[k] + '"]').forEach((a) => {
        const url = String(links[k] || '').trim();
        if (/^https?:\/\//i.test(url)) { a.href = url; a.hidden = false; } else { a.hidden = true; }
      });
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  }

  // Active resume (picked in the admin panel). Falls back to the bundled PDF.
  function resumeFromApi() {
    if (!window.API_BASE || !window.fetch) return Promise.resolve(null);
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 2500);
    return fetch(window.API_BASE + '/api/resume?json=true', ctrl ? { signal: ctrl.signal } : {})
      .then((r) => (r.ok ? window.API_BASE + '/api/resume' : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  const dev = devSaved();
  window.whenContent = Promise.all([dev ? Promise.resolve(dev) : fetchSaved(), resumeFromApi()])
    .then(([saved, apiResume]) => {
      const site = merge(saved);
      applyLinks(site.links || {});
      if (apiResume) {
        site.resume = { url: apiResume, download: apiResume + '?download=1' };
        document.querySelectorAll('a[href$="Resume.pdf"]').forEach((a) => { a.href = site.resume.download; });
      }
      return site;
    });

  // ---------- shared helpers for pages ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function imageBox(src, className) {
    const box = el('div', className);
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      box.appendChild(img);
    }
    return box;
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
      } else if (type === 'image') {
        const fig = el('figure', 'blog-post-figure');
        fig.appendChild(imageBox(b.image, 'blog-post-photo'));
        if (b.caption) fig.appendChild(el('figcaption', null, b.caption));
        container.appendChild(fig);
      }
    });
  }

  window.siteUtil = { el, imageBox, renderBlocks };
})();
