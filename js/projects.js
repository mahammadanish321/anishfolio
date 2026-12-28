// Projects: each project picks a category, and the category decides how it is shown.
//   web      → laptop + phone with screenshots (desktopImage / mobileImage)
//   mobile   → phone only (mobileImage)
//   desktop  → laptop only (desktopImage)
//   backend  → terminal card with a code / API sample (code)
//   ai       → input → prediction card with confidence bars (ai)
// The list comes from js/content.js (editable in the admin panel).
window.whenContent.then(function (SITE) {
  const list = document.getElementById('projectList');
  const previewOnly = Boolean(document.getElementById('mockupPreview'));   // admin preview frame
  if (!list && !previewOnly) return;

  const PROJECT_CATEGORIES = SITE.projectCategories || [];
  const PROJECTS = SITE.projects || [];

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
      img.src = window.fitImg ? window.fitImg(image, 1100) : image;
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = alt;
      img.loading = 'lazy';
      box.appendChild(img);
    } else {
      box.appendChild(fallback);
    }
    return box;
  }

  // ---------- screens: image or live HTML ----------
  // Virtual screen size each device's HTML is laid out at, then scaled to fit.
  const VIRTUAL = { laptop: [1280, 800], phone: [390, 844], tablet: [1024, 768], browser: [1280, 760], monitor: [1600, 900], phone2: [390, 844], watch: [200, 240], image: [1200, 800] };
  const fitObserver = 'ResizeObserver' in window
    ? new ResizeObserver((entries) => entries.forEach((e) => {
        const f = e.target.querySelector('.screen-frame');
        if (f) f.style.transform = 'scale(' + (e.contentRect.width / Number(f.dataset.w)) + ')';
      }))
    : null;

  function liveScreen(className, kind, html, title) {
    const box = el('div', className + ' has-frame');
    const [w, h] = VIRTUAL[kind];
    const f = el('iframe', 'screen-frame');
    // Sandboxed: scripts run, but it can't touch this site, cookies or storage.
    f.setAttribute('sandbox', 'allow-scripts');
    f.setAttribute('loading', 'lazy');
    f.setAttribute('tabindex', '-1');
    f.title = title;
    f.dataset.w = w;
    f.style.width = w + 'px';
    f.style.height = h + 'px';
    f.srcdoc = html;
    box.appendChild(f);
    if (fitObserver) fitObserver.observe(box);
    return box;
  }

  // One device screen. Uses p.screens[kind] ({type:'image'|'html', image, html});
  // falls back to the older desktopImage / mobileImage fields.
  function deviceScreen(className, kind, p, fallback) {
    const s = (p.screens && p.screens[kind]) || {};
    if (s.type === 'html' && s.html) return liveScreen(className, kind, s.html, p.title + ' preview');
    const legacy = kind === 'phone' ? p.mobileImage : (kind === 'phone2' || kind === 'watch') ? '' : p.desktopImage;
    return screen(className, s.image || legacy, p.title + ' on ' + kind, fallback);
  }

  // Mockup chosen per project in the admin panel.
  const MOCKUPS = {
    'laptop-phone'(p) {
      const wrap = el('div', 'devices');
      const laptop = el('div', 'laptop');
      laptop.append(deviceScreen('laptop-screen', 'laptop', p, mockDashboard()), el('div', 'laptop-base'));
      const phone = el('div', 'phone');
      phone.appendChild(deviceScreen('phone-screen', 'phone', p, mockList()));
      wrap.append(laptop, phone);
      return wrap;
    },
    laptop(p) {
      const wrap = el('div', 'devices devices--laptop');
      const laptop = el('div', 'laptop');
      laptop.append(deviceScreen('laptop-screen', 'laptop', p, mockDashboard()), el('div', 'laptop-base'));
      wrap.appendChild(laptop);
      return wrap;
    },
    phone(p) {
      const wrap = el('div', 'devices devices--phone');
      const phone = el('div', 'phone');
      phone.appendChild(deviceScreen('phone-screen', 'phone', p, mockList()));
      wrap.appendChild(phone);
      return wrap;
    },
    tablet(p) {
      const tablet = el('div', 'tablet');
      const s = (p.screens && p.screens.tablet) || {};
      if (!s.image && !(s.type === 'html' && s.html) && p.ai) return visuals.ai(p);
      tablet.appendChild(deviceScreen('tablet-screen', 'tablet', p, mockDashboard()));
      return tablet;
    },
    terminal(p) { return visuals.backend(p); },
    none() { return null; },
    browser(p) {
      const win = el('div', 'mk-browser');
      const bar = el('div', 'mk-browser-bar');
      bar.append(el('span'), el('span'), el('span'), el('div', 'mk-browser-url', (p.docs && p.docs.liveUrl || '').replace(/^https?:\/\//, '') || p.title));
      win.append(bar, deviceScreen('mk-browser-screen', 'browser', p, mockDashboard()));
      return win;
    },
    monitor(p) {
      const wrap = el('div', 'mk-monitor');
      wrap.append(deviceScreen('mk-monitor-screen', 'monitor', p, mockDashboard()), el('div', 'mk-monitor-neck'), el('div', 'mk-monitor-foot'));
      return wrap;
    },
    'two-phones'(p) {
      const wrap = el('div', 'mk-pair');
      ['phone', 'phone2'].forEach((k) => {
        const ph = el('div', 'phone mk-phone');
        ph.appendChild(deviceScreen('phone-screen', k, p, mockList()));
        wrap.appendChild(ph);
      });
      return wrap;
    },
    'tablet-phone'(p) {
      const wrap = el('div', 'mk-tabphone');
      const tab = el('div', 'tablet');
      tab.appendChild(deviceScreen('tablet-screen', 'tablet', p, mockDashboard()));
      const ph = el('div', 'phone mk-phone');
      ph.appendChild(deviceScreen('phone-screen', 'phone', p, mockList()));
      wrap.append(tab, ph);
      return wrap;
    },
    watch(p) {
      const wrap = el('div', 'mk-watch');
      wrap.append(el('div', 'mk-watch-band'), deviceScreen('mk-watch-screen', 'watch', p, mockList()), el('div', 'mk-watch-band'));
      return wrap;
    },
    image(p) { return deviceScreen('mk-image', 'image', p, mockDashboard()); },
  };

  // ---------- one visual per category (older projects without a mockup) ----------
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
      // Only show the phone when there's a real mobile screenshot (or no image at all)
      if (p.mobileImage || !p.desktopImage) wrap.append(laptop, phone);
      else { wrap.classList.add('devices-solo'); wrap.append(laptop); }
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

  // Admin preview: draw one project's mockup on request, nothing else.
  if (previewOnly) {
    const stage = document.getElementById('mockupPreview');
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'mockup-preview') return;
      const p = e.data.project || {};
      stage.innerHTML = '';
      let v = null;
      try { v = MOCKUPS[p.mockup] ? MOCKUPS[p.mockup](p) : (visuals[p.category] || visuals.web)(p); } catch (err) { v = null; }
      if (v) { v.setAttribute('aria-hidden', 'true'); stage.appendChild(v); }
      else stage.appendChild(el('p', 'mockup-preview-empty', p.mockup === 'none' ? 'No mockup: the text uses the full width.' : 'Nothing to show yet. Add a screenshot or HTML.'));
    });
    parent.postMessage({ type: 'mockup-preview-ready' }, location.origin);
    return;
  }

  // ---------- render ----------
  const isSinglePage = Boolean(document.querySelector('.projects-single-view'));
  const projectsLi = document.querySelector('.roadmap-link[href="#projects"]')?.closest('li');
  const subWrap = projectsLi ? el('div', 'roadmap-sub-wrap') : null;
  const subList = projectsLi ? el('ul', 'roadmap-sub') : null;
  if (subList) subList.setAttribute('aria-label', 'Projects list');

  function buildDocs(docs) {
    const wrap = el('div', 'project-docs');

    if ((Array.isArray(docs.stack) && docs.stack.length) || docs.repoUrl || docs.liveUrl || docs.status || docs.role) {
      const meta = el('div', 'doc-meta');
      const left = el('div', 'doc-meta-left');
      if (docs.status || docs.role) {
        const infoLine = el('p', 'doc-facts');
        infoLine.textContent = [docs.status, docs.role].filter(Boolean).join(' · ');
        left.appendChild(infoLine);
      }
      if (Array.isArray(docs.stack) && docs.stack.length) {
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

    if (Array.isArray(docs.prerequisites) && docs.prerequisites.length) {
      const block = el('section', 'doc-block');
      block.appendChild(el('h4', 'doc-heading', 'Prerequisites'));
      const line = el('p', 'doc-step-text', docs.prerequisites.join(' · '));
      block.appendChild(line);
      wrap.appendChild(block);
    }

    if (typeof docs.overview === 'string') docs.overview = [docs.overview];
    if (Array.isArray(docs.overview) && docs.overview.length) {
      const block = el('section', 'doc-block');
      block.appendChild(el('h4', 'doc-heading', docs.features ? 'Overview' : 'Key Features'));
      const ul = el('ul', 'doc-list');
      docs.overview.forEach((item) => ul.appendChild(el('li', null, item)));
      block.appendChild(ul);
      wrap.appendChild(block);
    }

    if (Array.isArray(docs.sections) && docs.sections.length) {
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


    // Anything else in the JSON (any shape a GPT gives), shown neatly.
    const KNOWN = ['status', 'role', 'stack', 'liveUrl', 'repoUrl', 'prerequisites', 'overview', 'sections', 'html'];
    const nice = (k) => String(k).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\bai ml\b/i, 'AI / ML').replace(/^./, (c) => c.toUpperCase());
    const isUrl = (v) => typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim());
    const linkEl = (label, url) => { const a = el('a', 'doc-link', label); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
    function value(v) {
      if (v == null || v === '') return null;
      if (typeof v !== 'object') return isUrl(v) ? linkEl(String(v).replace(/^https?:\/\/(www\.)?/, ''), v) : el('p', 'doc-step-text', String(v));
      if (Array.isArray(v)) {
        if (!v.length) return null;
        if (v.every((x) => typeof x !== 'object')) {
          const short = v.every((x) => String(x).length <= 28);
          if (short) { const tags = el('div', 'doc-tags'); v.forEach((t) => tags.appendChild(el('span', 'doc-tag', String(t)))); return tags; }
          const ul = el('ul', 'doc-list'); v.forEach((t) => ul.appendChild(el('li', null, String(t)))); return ul;
        }
        // list of links
        if (v.every((x) => x && typeof x === 'object' && (x.url || x.href))) {
          const row = el('div', 'doc-links'); v.forEach((x) => row.appendChild(linkEl(x.label || x.title || x.name || x.url, x.url || x.href))); return row;
        }
        const list = el('div', 'doc-cards');
        v.forEach((x, i) => {
          if (!x || typeof x !== 'object') { const c = value(x); if (c) list.appendChild(c); return; }
          const card = el('div', 'doc-step');
          const title = x.title || x.name || x.heading || x.label;
          const num = x.step != null ? x.step + '. ' : '';
          if (title) card.appendChild(el('h5', 'doc-step-title', num + title));
          Object.keys(x).forEach((k) => {
            if (['title', 'name', 'heading', 'label', 'step'].includes(k)) return;
            if (k === 'code') {
              const box = el('div', 'doc-code-box'); const pre = el('pre', 'doc-code'); pre.textContent = String(x.code);
              const cp = el('button', 'doc-copy', 'Copy'); cp.type = 'button';
              cp.addEventListener('click', () => navigator.clipboard?.writeText(String(x.code)).then(() => { cp.textContent = 'Copied'; setTimeout(() => { cp.textContent = 'Copy'; }, 1500); }));
              box.append(cp, pre); card.appendChild(box); return;
            }
            const c = value(x[k]); if (c) card.appendChild(c);
          });
          list.appendChild(card);
        });
        return list;
      }
      // object: e.g. stack groups { frontend: [...], backend: [...] }
      const box = el('div', 'doc-groups');
      Object.keys(v).forEach((k) => {
        const c = value(v[k]); if (!c) return;
        const g = el('div', 'doc-group');
        g.append(el('span', 'doc-group-label', nice(k)), c);
        box.appendChild(g);
      });
      return box.childNodes.length ? box : null;
    }
    if (docs.stack && typeof docs.stack === 'object' && !Array.isArray(docs.stack)) {
      const c = value(docs.stack);
      if (c) { const block = el('section', 'doc-block'); block.append(el('h4', 'doc-heading', 'Tech stack'), c); wrap.appendChild(block); }
    }
    Object.keys(docs).filter((k) => !KNOWN.includes(k)).forEach((k) => {
      const c = value(docs[k]); if (!c) return;
      const block = el('section', 'doc-block');
      block.append(el('h4', 'doc-heading', nice(k)), c);
      wrap.appendChild(block);
    });
    if (docs.html) wrap.appendChild(window.siteUtil.htmlBlock(docs.html, 'doc-html'));

    return wrap;
  }

  // Home shows only projects ticked "Show on home page" in the admin panel;
  // projects.html shows them all. Ids keep the full-list number.
  let shownNo = 0;
  PROJECTS.forEach((p, i) => {
    if (!isSinglePage && p.showOnHome === false) return;
    shownNo += 1;
    const article = el('article', 'project project--' + p.category);
    article.id = 'project-' + (i + 1);
    const info = el('div', 'project-info');
    const head = el('header', 'project-head');
    if (!isSinglePage) {
      const num = el('span', 'project-num', roman(shownNo) + '.');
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

    // Home page: first project open, the rest collapsed to their title.
    if (!isSinglePage) {
      head.classList.add('project-toggle');
      head.setAttribute('role', 'button');
      head.tabIndex = 0;
      head.insertAdjacentHTML('beforeend',
        '<svg class="project-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      const setOpen = (open) => {
        article.classList.toggle('is-collapsed', !open);
        head.setAttribute('aria-expanded', String(open));
      };
      setOpen(shownNo === 1);
      article.expand = () => setOpen(true);
      const flip = (e) => {
        if (e.target.closest('a')) return;
        setOpen(article.classList.contains('is-collapsed'));
      };
      head.addEventListener('click', flip);
      head.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(e); }
      });
    }
    const visual = MOCKUPS[p.mockup] ? MOCKUPS[p.mockup](p) : (visuals[p.category] || visuals.web)(p);
    if (visual) {
      visual.setAttribute('aria-hidden', 'true');
      article.append(info, visual);
    } else {
      article.classList.add('project--novisual');   // "No mockup": text uses full width
      article.append(info);
    }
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

  // Open a collapsed project when something links or scrolls to it.
  function openFromHash() {
    const t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.expand) t.expand();
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#project-"]');
    const t = a && document.getElementById(a.getAttribute('href').slice(1));
    if (t && t.expand) t.expand();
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

    // Projects whose category was deleted still get listed, under "Other".
    const known = new Set(PROJECT_CATEGORIES.map((c) => c.id));
    const cats = PROJECTS.some((p) => !known.has(p.category))
      ? PROJECT_CATEGORIES.concat([{ id: '__other', label: 'Other', title: 'Other' }])
      : PROJECT_CATEGORIES;
    // Categories with no projects are not shown.
    const inCat = (cat, p) => (cat.id === '__other' ? !known.has(p.category) : p.category === cat.id);
    cats.filter((cat) => PROJECTS.some((p) => inCat(cat, p))).forEach((cat, idx) => {
      const matches = PROJECTS
        .map((p, i) => ({ project: p, id: 'project-' + (i + 1), index: i }))
        .filter((item) => (cat.id === '__other' ? !known.has(item.project.category) : item.project.category === cat.id));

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

    // Own link per project: /projects/merge (live site) or ?p=merge (anywhere).
    const slugOf = (i) => String((PROJECTS[i] && PROJECTS[i].title) || 'project-' + (i + 1)).toLowerCase()
      .normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'project-' + (i + 1);
    const idToSlug = (id) => slugOf(Number(String(id).replace('project-', '')) - 1);
    const slugToId = (slug) => { const i = PROJECTS.findIndex((p, n) => slugOf(n) === slug); return i >= 0 ? 'project-' + (i + 1) : ''; };
    const pretty = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const baseTitle = document.title;
    function setProjectUrl(id) {
      const slug = idToSlug(id);
      const url = pretty ? '/projects/' + slug : 'projects.html?p=' + slug;
      history.replaceState(null, '', url);
      const p = PROJECTS[Number(String(id).replace('project-', '')) - 1];
      if (!p) return;
      document.title = p.title + ' | Mahammad Anish';
      const desc = String(p.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
      const set = (sel, attr, val) => { const m = document.querySelector(sel); if (m && val) m.setAttribute(attr, val); };
      set('meta[name="description"]', 'content', desc);
      set('meta[property="og:title"]', 'content', document.title);
      set('meta[property="og:description"]', 'content', desc);
      set('link[rel="canonical"]', 'href', 'https://www.mahammadanish.me/projects/' + slug);
    }
    void baseTitle;

    function showProject(id) {
      const target = articles.find((a) => a.id === id) || articles[0];
      if (!target) return;
      setProjectUrl(target.id);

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
    });

    list.addEventListener('click', (e) => {
      const link = e.target.closest('.doc-pager-link');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#project-')) return;
      e.preventDefault();
      const targetId = href.slice(1);
      showProject(targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('hashchange', () => {
      if (location.hash.startsWith('#project-')) {
        showProject(location.hash.slice(1));
      }
    });

    const pathSlug = (location.pathname.match(/\/projects\/([a-z0-9-]+)\/?$/) || [])[1];
    const querySlug = new URLSearchParams(location.search).get('p');
    const initialId = location.hash.startsWith('#project-')
      ? location.hash.slice(1)
      : (slugToId(pathSlug || querySlug || '') || (articles[0] ? articles[0].id : ''));
    if (initialId) showProject(initialId);
  }
});
