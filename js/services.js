// Services statement: text comes from the admin settings (services_text),
// with [word](...) markup turned into underlined words.
(function () {
  const el = document.getElementById('servicesText');
  if (!el) return;

  // Intro text: a short self-introduction. [word](x) = underlined.
  const DEFAULT_TEXT =
    "Hi, I'm Anish — a [full-stack developer](u) who builds " +
    '[fast, reliable](u) web apps that people [enjoy using.](u)';

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Escape first, then underline the marked words — admin text can never inject HTML.
  // The (colour) part of [word](colour) is ignored: important words are simply underlined.
  function render(text) {
    return escapeHtml(text).replace(/\[(.+?)\]\((.*?)\)/g, (match, word) =>
      '<span class="highlight">' + word + '</span>'
    );
  }

  async function load() {
    let text = DEFAULT_TEXT;
    try {
      const resp = await fetch(window.API_BASE + '/api/settings/services_text');
      if (resp.ok) {
        const data = await resp.json();
        text = (data.data && data.data.value) || data.value || DEFAULT_TEXT;
      }
    } catch (err) {
      // Backend unreachable: keep the default sentence.
    }
    el.innerHTML = render(text);
  }

  // Show the default right away so the section is never empty, then refresh from the backend.
  el.innerHTML = render(DEFAULT_TEXT);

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
