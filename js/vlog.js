// Vlog page: every vlog gets a large video area, title, date and description.
// Vlogs come from js/content.js (admin panel); `video` = YouTube embed link.
(function () {
  const root = document.getElementById('vlogPosts');
  const roadmap = document.querySelector('#pageRoadmap ol');
  if (!root) return;

  window.whenContent.then(function (SITE) {
  const VLOGS = SITE.vlogs || [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  VLOGS.forEach((v, i) => {
    const id = 'vlog-' + (i + 1);
    const num = String(i + 1).padStart(2, '0');
    const item = el('article', 'vlog-full-item');
    item.id = id;

    const player = el('div', 'vlog-full-player');
    if (v.video) {
      const frame = document.createElement('iframe');
      frame.src = v.video;
      frame.title = v.title;
      frame.loading = 'lazy';
      frame.allow = 'accelerometer; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      player.appendChild(frame);
    } else {
      if (v.thumbnail) player.appendChild(window.siteUtil.imageBox(v.thumbnail, 'vlog-full-thumb'));
      const play = el('span', 'vlog-play');
      play.setAttribute('aria-hidden', 'true');
      player.appendChild(play);
    }

    item.append(
      player,
      el('p', 'vlog-full-meta', num + ' — ' + v.date),
      el('h2', 'vlog-full-title', v.title),
      el('p', 'vlog-full-desc', v.description)
    );
    root.appendChild(item);

    if (roadmap) {
      const li = document.createElement('li');
      const a = el('a', 'roadmap-link');
      a.href = '#' + id;
      a.append(el('span', 'roadmap-num', num), el('span', 'roadmap-label', v.title));
      li.appendChild(a);
      roadmap.appendChild(li);
    }
  });
  });
})();
