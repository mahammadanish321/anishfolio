// Intro statement: text and photo come from js/content.js (admin panel),
// with [word](...) markup turned into underlined words.
(function () {
  const el = document.getElementById('servicesText');
  if (!el) return;

  // Intro text: a short self-introduction. [word](x) = underlined.
  const DEFAULT_TEXT =
    "Hi, I'm Anish — a B.Tech student at Gargi Memorial Institute of Technology with a passion for " +
    '[full-stack development](u) and [artificial intelligence](u).';

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Escape first, then underline the marked words — admin text can never inject HTML.
  // The (colour) part of [word](colour) is ignored: important words are simply underlined.
  function render(text) {
    const body = escapeHtml(text.replace(/\.$/, '')).replace(/\[(.+?)\]\((.*?)\)/g, (match, word) =>
      '<span class="highlight">' + word + '</span>'
    );
    return (
      body +
      '... <a class="project-more" href="profile.html">' +
        '<span class="project-more-text">See full profile</span>' +
        '<svg class="project-more-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
          '<path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
      '</a>'
    );
  }

  // Show the default right away so the section is never empty, then refresh from the backend.
  el.innerHTML = render(DEFAULT_TEXT);

  // Auto-fit (desktop): if the intro text would push the section past one screen,
  // shrink it step by step until everything fits beside the photo.
  const intro = document.getElementById('home');
  const desktop = window.matchMedia('(min-width: 861px)');
  let fitting = false;
  function fit() {
    if (!intro || fitting) return;
    fitting = true;
    let f = 1;
    intro.style.setProperty('--fit', f);
    // Shrink-to-fit only on real desktop screens. Landscape phones/tablets are
    // short, so fitting one screen made the text unreadable: let them scroll.
    if (desktop.matches && window.innerHeight >= 640) {
      const limit = window.innerHeight - 48 + 1;   // the intro's one-screen height
      const text = intro.querySelector('.intro-text');
      const photo = intro.querySelector('.intro-portrait img');
      // Text must end above the shoulders, where the body gets wide and lines get squeezed.
      const tooLong = () => {
        if (!photo) return intro.offsetHeight > limit;
        // Photo sits on the intro's bottom edge (measured without its rise-in animation).
        const ph = photo.offsetHeight;
        const photoTop = intro.getBoundingClientRect().bottom - ph;
        return intro.offsetHeight > limit ||
          text.getBoundingClientRect().bottom > photoTop + ph * 0.56;
      };
      // Largest size that fits: little text → big, lots of text → smaller.
      let lo = 0.72, hi = 1;   // never below ~72%: readable first, one-screen second
      intro.style.setProperty('--fit', hi);
      if (tooLong()) {
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          intro.style.setProperty('--fit', mid);
          if (tooLong()) hi = mid; else lo = mid;
        }
        f = Math.floor(lo * 100) / 100;
        intro.style.setProperty('--fit', f);
      }
    }
    fitting = false;
  }
  fit();
  if (document.fonts) document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
  // Chat opening/closing changes the column width.
  if ('ResizeObserver' in window) {
    let lastW = 0;
    new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w !== lastW) { lastW = w; fit(); }
    }).observe(intro);
  }

  // Saved text/photo from the admin panel
  window.whenContent.then((SITE) => {
    const intro = SITE.intro || {};
    const old = document.querySelector('.intro-html');
    if (old) old.remove();
    const htmlMode = intro.mode === 'html' || (!intro.mode && intro.html && !intro.text);
    if (htmlMode && intro.html && window.siteUtil) {
      el.hidden = true;
      el.closest('.reveal-on-scroll').appendChild(window.siteUtil.htmlBlock(intro.html, 'intro-html'));
    } else {
      el.hidden = false;
      if (intro.text) el.innerHTML = render(intro.text);
    }
    const img = document.querySelector('.intro-photo img');
    if (img && intro.photo) img.src = window.fitImg ? window.fitImg(intro.photo, 500) : intro.photo;
    fit();
  });

  // Reveal with the blur-in animation when the section scrolls into view.
  const section = el.closest('.reveal-on-scroll');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    io.observe(section);
  } else {
    section.classList.add('is-revealed');
  }
})();
