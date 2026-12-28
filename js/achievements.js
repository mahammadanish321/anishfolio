// Achievements: list comes from js/content.js (admin panel).
(function () {
  const list = document.getElementById('achievementList');
  if (!list) return;

  const DEFAULT_ACHIEVEMENTS = [
    {
      title: '1st Place — Campus Hackathon',
      description:
        'Built a full-stack real-time collaboration tool in 24 hours with Node.js, Express, and MongoDB, winning first place among 40+ participating teams.',
      eventDate: '2026-03-15',
      imageUrl: 'assets/achievement-example.svg', // example image; replace with a real photo
    },
    {
      title: 'Open Source Contributor',
      description:
        'Contributed UI accessibility fixes, documentation improvements, and API bug patches across community JavaScript repositories.',
      eventDate: '2025-10-20',
      imageUrl: '',
    },
    {
      title: 'Full-Stack Web Certification',
      description:
        'Completed intensive coursework covering REST API architecture, MongoDB data modeling, authentication, and responsive frontend engineering.',
      eventDate: '2025-06-10',
      imageUrl: '',
    },
  ];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatDate(raw) {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }

  // Each achievement opens and closes (details/summary). The description and
  // photo show only when it is open. The first one starts open.
  // Full page (achievements.html): list every achievement in the sidebar
  const roadmap = document.querySelector('#pageRoadmap ol');
  function addRoadmapLink(id, i, title) {
    if (!roadmap) return;
    const li = document.createElement('li');
    const a = el('a', 'roadmap-link');
    a.href = '#' + id;
    a.append(el('span', 'roadmap-num', String(i + 1).padStart(2, '0')), el('span', 'roadmap-label', title));
    li.appendChild(a);
    roadmap.appendChild(li);
  }

  function render(items) {
    list.innerHTML = '';
    if (roadmap) roadmap.innerHTML = '';
    items.forEach((item, i) => {
      const card = el('article', 'achievement');
      const details = el('details', 'ach-details');
      if (i === 0) details.open = true;

      const head = el('summary', 'ach-head');
      const info = el('span', 'achievement-info');
      const dateStr = formatDate(item.eventDate);
      if (dateStr) info.appendChild(el('span', 'achievement-date', dateStr));
      // On the home page the heading opens this achievement on the full page.
      if (!roadmap) {
        const link = el('a', 'achievement-title achievement-link', item.title);
        link.href = 'achievements.html#achievement-' + (i + 1);
        link.addEventListener('click', (e) => e.stopPropagation());
        info.appendChild(link);
      } else {
        info.appendChild(el('span', 'achievement-title', item.title));
      }
      const chevron = el('span', 'exp-chevron');
      chevron.setAttribute('aria-hidden', 'true');
      head.append(info, chevron);

      const body = el('div', 'ach-body');
      body.appendChild(el('p', 'achievement-desc', item.description));
      const pics = [item.imageUrl].concat(Array.isArray(item.images) ? item.images : []).filter((x) => typeof x === 'string' && x.trim());
      if (pics.length) {
        const media = el('div', 'achievement-media' + (pics.length > 1 ? ' is-gallery' : ''));
        pics.forEach((src, n) => {
          const img = document.createElement('img');
          img.src = window.fitImg ? window.fitImg(src, pics.length > 1 ? 600 : 900) : src;
          img.loading = 'lazy'; img.decoding = 'async';
          img.alt = item.title + (pics.length > 1 ? ' (photo ' + (n + 1) + ')' : '');
          img.loading = 'lazy';
          media.appendChild(img);
        });
        body.appendChild(media);
      }

      details.append(head, body);
      card.appendChild(details);
      card.id = 'achievement-' + (i + 1);
      addRoadmapLink(card.id, i, item.title);
      list.appendChild(card);
    });
  }

  // Shown right away, then replaced by the saved list from the admin panel.
  window.whenContent.then((SITE) => {
    render(Array.isArray(SITE.achievements) ? SITE.achievements : DEFAULT_ACHIEVEMENTS);
    openFromHash();
  });

  // achievements.html#achievement-2 → open that one and scroll to it
  function openFromHash() {
    if (!roadmap) return;
    const card = location.hash && document.getElementById(location.hash.slice(1));
    if (!card || !card.classList.contains('achievement')) return;
    list.querySelectorAll('.ach-details').forEach((d) => { d.open = d.closest('.achievement') === card; });
    requestAnimationFrame(() => card.scrollIntoView({ block: 'start' }));
  }
  window.addEventListener('hashchange', openFromHash);
})();
