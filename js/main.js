// Highlight the roadmap point for the section currently in view.
// Waits for sections.js to build the roadmap from the saved content.
window.whenContent.then(function () {
  const links = Array.from(document.querySelectorAll('.roadmap-link'));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function setActive(id) {
    links.forEach((link) => {
      const active = link.getAttribute('href') === '#' + id;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
        // Keep the active item visible in the horizontal strip on small screens.
        // (Scroll only the strip itself, so the page's smooth scroll isn't interrupted.)
        const strip = link.closest('ol');
        if (strip && strip.scrollWidth > strip.clientWidth) {
          const li = link.parentElement;
          strip.scrollTo({ left: li.offsetLeft - 16, behavior: 'smooth' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // A section counts as "current" once its top passes a line ~35% down the viewport.
  let ticking = false;
  function update() {
    ticking = false;
    const line = window.innerHeight * 0.35;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    // At the very bottom of the page, the last section is current.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }
    if (current) setActive(current.id);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
});
