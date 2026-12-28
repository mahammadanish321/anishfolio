// Home page sections: order, titles, show/hide and custom sections all come
// from js/content.js (admin panel). Also fills Experience, Vlog and Blog.
// Runs before projects.js / main.js, which use the roadmap built here.
window.whenContent.then(function (SITE) {
  const main = document.querySelector('main.content');
  const roadmap = document.querySelector('.roadmap[aria-label="Sections"] ol');
  if (!main) return;
  const { el, imageBox, renderBlocks } = window.siteUtil;

  // Safe id for custom sections (letters, numbers, dashes only)
  const safeId = (id) => String(id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);

  // ---------- section fillers ----------
  function fillExperience(section) {
    const list = section.querySelector('.timeline');
    if (!list) return;
    list.innerHTML = '';
    (SITE.experience || []).forEach((job, i) => {
      const li = el('li', 'timeline-item');
      li.id = 'exp-' + (i + 1);
      const d = el('details', 'exp');
      if (i === 0) d.open = true;
      const head = el('summary', 'exp-head');
      const mainCol = el('span', 'exp-main');
      mainCol.append(el('span', 'timeline-role', job.role), el('span', 'timeline-org', job.org));
      const chev = el('span', 'exp-chevron');
      chev.setAttribute('aria-hidden', 'true');
      head.append(el('span', 'timeline-date', job.date), mainCol, chev);
      d.append(head, el('p', 'timeline-desc', job.description));
      li.appendChild(d);
      list.appendChild(li);
    });
  }

  function fillVlog(section) {
    const list = section.querySelector('.vlog-list');
    if (!list) return;
    list.innerHTML = '';
    (SITE.vlogs || []).forEach((v, i) => {
      const card = el('article', 'vlog-card');
      card.id = 'vlog-card-' + (i + 1);
      const thumb = el('a', 'vlog-thumb');
      thumb.href = 'vlog.html#vlog-' + (i + 1);
      thumb.setAttribute('aria-label', 'Watch: ' + v.title);
      if (v.thumbnail) thumb.appendChild(imageBox(v.thumbnail, 'vlog-thumb-img'));
      thumb.appendChild(el('span', 'vlog-play'));
      card.append(thumb, el('p', 'vlog-date', v.date), el('h3', 'vlog-title', v.title));
      list.appendChild(card);
    });
  }

  function shortDate(raw) {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? String(raw || '') : d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }

  function firstImage(post) {
    if (post.cover) return post.cover;
    for (const b of post.body || []) {
      if (b && b.type === 'image' && b.image) return b.image;
      if (b && b.type === 'images' && b.images && b.images[0]) return b.images[0];
    }
    return '';
  }

  function fillBlog(section) {
    const list = section.querySelector('.blog-list');
    if (!list) return;
    list.innerHTML = '';
    (SITE.blogs || []).forEach((post, i) => {
      const card = el('article', 'blog-card');
      card.id = 'blog-card-' + (i + 1);
      const img = firstImage(post);
      if (img) card.appendChild(imageBox(img, 'blog-image'));
      const text = el('div', 'blog-text');
      text.appendChild(el('p', 'blog-date', [shortDate(post.date), post.readTime].filter(Boolean).join(' · ')));
      const h = el('h3', 'blog-title');
      const a = el('a', null, post.title);
      a.href = 'blog.html#post-' + (i + 1);
      h.appendChild(a);
      text.append(h, el('p', 'blog-excerpt', post.excerpt));
      card.appendChild(text);
      list.appendChild(card);
    });
  }

  function buildCustom(cfg) {
    const section = el('section', 'section custom-section');
    section.id = safeId(cfg.id);
    section.append(el('p', 'section-kicker'), el('h2', 'section-title'));
    const body = el('div', 'blog-post-body custom-section-body');
    renderBlocks(cfg.body, body);
    body.querySelectorAll('.block-heading').forEach((h, i) => { h.id = section.id + '-h' + (i + 1); });
    section.appendChild(body);
    // Entries: like projects inside the Projects section, each with its own content.
    const items = (Array.isArray(cfg.items) ? cfg.items : []).filter((x) => x && (x.title || (x.body || []).length));
    if (items.length) {
      const list = el('div', 'custom-items');
      items.forEach((it, i) => {
        const art = el('article', 'custom-item');
        art.id = section.id + '-item-' + (i + 1);
        const head = el('header', 'custom-item-head');
        head.appendChild(el('span', 'custom-item-num', String(i + 1).padStart(2, '0')));
        const titles = el('div');
        titles.appendChild(el('h3', 'custom-item-title', it.title || 'Untitled'));
        if (it.subtitle) titles.appendChild(el('p', 'custom-item-sub', it.subtitle));
        head.appendChild(titles);
        art.appendChild(head);
        if (it.image) art.appendChild(imageBox(it.image, 'custom-item-cover'));
        const b = el('div', 'blog-post-body custom-item-body');
        renderBlocks(it.body, b);
        art.appendChild(b);
        list.appendChild(art);
      });
      section.appendChild(list);
    }
    return section;
  }

  // ---------- order, titles, numbers, visibility ----------
  const existing = {};
  main.querySelectorAll(':scope > section[id]').forEach((s) => { existing[s.id] = s; });
  const fillers = { experience: fillExperience, vlog: fillVlog, blog: fillBlog };

  const shown = [];
  (SITE.sections || []).forEach((cfg) => {
    let section = cfg.type === 'custom' ? buildCustom(cfg) : existing[cfg.id];
    if (!section || !section.id) return;
    delete existing[section.id];
    if (cfg.visible === false) { section.remove(); return; }
    // Hide list sections that have nothing in them yet (add items in the admin panel)
    const EMPTY = { experience: 'experience', vlog: 'vlogs', blog: 'blogs', achievements: 'achievements' };
    if (EMPTY[cfg.type] && !(SITE[EMPTY[cfg.type]] || []).length) { section.remove(); return; }
    if (fillers[cfg.type]) fillers[cfg.type](section);
    main.appendChild(section);           // re-append in the saved order
    shown.push({ section, cfg });
  });
  // Built-in sections missing from the saved list stay hidden.
  Object.values(existing).forEach((s) => s.remove());

  if (roadmap) roadmap.innerHTML = '';
  shown.forEach(({ section, cfg }, i) => {
    const num = String(i + 1).padStart(2, '0');
    const title = cfg.title || section.id;
    const kicker = section.querySelector('.section-kicker');
    if (kicker) kicker.textContent = num + ' — ' + title;
    const titleText = section.querySelector('.section-title-text') || section.querySelector('.section-title');
    if (titleText && !titleText.querySelector('a')) titleText.textContent = title;

    if (roadmap) {
      const li = document.createElement('li');
      const a = el('a', 'roadmap-link' + (i === 0 ? ' is-active' : ''));
      a.href = '#' + section.id;
      a.append(el('span', 'roadmap-num', num), el('span', 'roadmap-label', title));
      li.appendChild(a);
      const subs = subItems(cfg, section);
      if (subs.length) addSubList(li, a, subs);
      roadmap.appendChild(li);
    }
  });

  // ---------- subheadings under each section in the left panel ----------
  // (Projects builds its own list in projects.js.)
  function subItems(cfg, section) {
    const pick = (arr, label, idFn) => (arr || []).map((x, i) => ({ label: label(x), href: '#' + idFn(i) }));
    switch (cfg.type) {
      case 'experience': return pick(SITE.experience, (x) => x.role, (i) => 'exp-' + (i + 1));
      case 'vlog': return pick(SITE.vlogs, (x) => x.title, (i) => 'vlog-card-' + (i + 1));
      case 'blog': return pick(SITE.blogs, (x) => x.title, (i) => 'blog-card-' + (i + 1));
      case 'achievements': return pick(SITE.achievements, (x) => x.title, (i) => 'achievement-' + (i + 1));
      case 'custom': {
        const items = Array.from(section.querySelectorAll('.custom-item'));
        if (items.length) return items.map((a) => ({ label: (a.querySelector('.custom-item-title') || {}).textContent, href: '#' + a.id }));
        return Array.from(section.querySelectorAll('.custom-section-body > .block-heading')).map((h) => ({ label: h.textContent, href: '#' + h.id }));
      }
      default: return [];
    }
  }

  function addSubList(li, link, subs) {
    const wrap = el('div', 'roadmap-sub-wrap');
    const ul = el('ul', 'roadmap-sub');
    subs.forEach((sub, i) => {
      const item = document.createElement('li');
      const a = el('a', 'roadmap-sub-link');
      a.href = sub.href;
      a.append(el('span', 'roadmap-sub-num', (i + 1) + '.'), el('span', 'roadmap-sub-title', sub.label || 'Untitled'));
      item.appendChild(a);
      ul.appendChild(item);
    });
    wrap.appendChild(ul);
    li.appendChild(wrap);

    link.setAttribute('aria-expanded', 'false');
    link.insertAdjacentHTML('beforeend',
      '<svg class="roadmap-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
      '<path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    link.addEventListener('click', () => {
      const willExpand = !li.classList.contains('is-expanded');
      li.classList.toggle('is-expanded', willExpand);
      li.classList.toggle('is-collapsed', !willExpand);
      link.setAttribute('aria-expanded', String(willExpand));
      if (!willExpand) link.blur();
    });
    li.addEventListener('mouseleave', () => li.classList.remove('is-collapsed'));
  }
});
