// Blog page: one post is shown at a time (its own page section), picked from
// the sidebar or the prev/next buttons, and kept in the URL hash (#post-2).
// Posts come from js/content.js (admin panel). A post's body is a list of
// text / image / image-row blocks in reading order, so images sit exactly
// where they were placed. Built with textContent (no HTML injection).
// Later the admin panel will supply these posts from the backend.
(function () {
  const root = document.getElementById('blogPosts');
  const roadmap = document.querySelector('#blogRoadmap ol');
  if (!root) return;

window.whenContent.then(function (SITE) {
  const POSTS = SITE.blogs || [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatDate(raw) {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function imageBox(src, className) {
    const box = el('div', className);
    if (src) {
      const img = document.createElement('img');
      img.src = window.fitImg ? window.fitImg(src, 900) : src;
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = '';
      img.loading = 'lazy';
      box.appendChild(img);
    }
    return box;
  }

  const sections = [];
  const links = [];

  POSTS.forEach((post, i) => {
    const id = 'post-' + (i + 1);
    const num = String(i + 1).padStart(2, '0');
    const section = el('article', 'section blog-post');
    section.id = id;
    section.hidden = true;

    section.appendChild(el('p', 'section-kicker', num + ' — ' + formatDate(post.date) + ' · ' + post.readTime));
    section.appendChild(el('h1', 'blog-post-title', post.title));

    if (post.cover) section.appendChild(window.siteUtil.imageBox(post.cover, 'blog-post-cover'));
    const body = el('div', 'blog-post-body');
    window.siteUtil.renderBlocks(post.body, body);
    section.appendChild(body);

    // Previous / next post
    const nav = el('nav', 'blog-post-nav');
    nav.setAttribute('aria-label', 'More posts');
    if (i > 0) {
      const prev = el('a', 'blog-post-prev', '← ' + POSTS[i - 1].title);
      prev.href = '#post-' + i;
      nav.appendChild(prev);
    }
    if (i < POSTS.length - 1) {
      const next = el('a', 'blog-post-next', POSTS[i + 1].title + ' →');
      next.href = '#post-' + (i + 2);
      nav.appendChild(next);
    }
    section.appendChild(nav);

    root.appendChild(section);
    sections.push(section);

    if (roadmap) {
      const li = document.createElement('li');
      const a = el('a', 'roadmap-link');
      a.href = '#' + id;
      a.append(el('span', 'roadmap-num', num), el('span', 'roadmap-label', post.title));
      li.appendChild(a);
      roadmap.appendChild(li);
      links.push(a);
    }
  });

  function show() {
    let idx = sections.findIndex((s) => '#' + s.id === location.hash);
    if (idx < 0) idx = 0;
    sections.forEach((s, i) => { s.hidden = i !== idx; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === idx));
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  show();
});
})();
