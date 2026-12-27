// Admin panel: log in with the admin password, edit every section, text,
// image and list of the website, then save it all to PUT /api/content.
// Everything is built with textContent / value (no HTML injection).
(function () {
  const API = window.API_BASE;
  const TOKEN_KEY = 'adminToken';
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let data = null;            // working copy of the content
  let dirty = false;
  let current = 'sections';   // active tab id

  // DEV MODE (localhost only): no password, changes are kept in this browser
  // (localStorage) instead of the backend, images are stored inline.
  // It can never turn on for the live site, which is not served from localhost.
  // Password is always required (the old localhost no-password mode is off).
  const DEV = false;
  const DEV_KEY = 'devContent';
  let openLast = false;      // open the item just added from the Sections panel

  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function btn(label, onClick, extra) {
    const b = el('button', 'btn btn-sm' + (extra ? ' ' + extra : ''), label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function api(path, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(API + path, Object.assign({}, options, { headers, credentials: 'include' }));
  }

  // ---------- dirty / save ----------
  function markDirty() {
    dirty = true;
    $('saveBtn').disabled = false;
    setState('Unsaved changes', 'is-dirty');
  }

  function setState(text, cls) {
    const s = $('saveState');
    s.textContent = text;
    s.className = 'save-state ' + (cls || '');
  }

  async function save() {
    $('saveBtn').disabled = true;
    setState('Saving…');
    if (DEV) {
      try {
        localStorage.setItem(DEV_KEY, JSON.stringify(data));
        dirty = false;
        setState('Saved in this browser ✓ (dev mode)', 'is-ok');
      } catch (err) {
        $('saveBtn').disabled = false;
        setState('Too big to save in the browser — use smaller images', 'is-error');
      }
      return;
    }
    try {
      const r = await api('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (r.status === 401) return logout('Your login expired. Please log in again.');
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'Save failed');
      dirty = false;
      setState('Saved ✓', 'is-ok');
    } catch (err) {
      $('saveBtn').disabled = false;
      setState(err.message || 'Save failed', 'is-error');
    }
  }

  window.addEventListener('beforeunload', (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- field builders (write straight into the object) ----------
  function textField(obj, key, label, opts = {}) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, label));
    const input = opts.multiline ? el('textarea') : el('input');
    if (!opts.multiline) input.type = opts.type || 'text';
    if (opts.code) input.className = 'code';
    input.value = obj[key] == null ? '' : obj[key];
    input.addEventListener('input', () => {
      obj[key] = input.value;
      markDirty();
      if (opts.onInput) opts.onInput(input.value);
    });
    wrap.appendChild(input);
    if (opts.hint) wrap.appendChild(el('small', null, opts.hint));
    return wrap;
  }

  function selectField(obj, key, label, options, onChange) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, label));
    const sel = el('select');
    options.forEach((o) => {
      const opt = el('option', null, o.label);
      opt.value = o.value;
      sel.appendChild(opt);
    });
    sel.value = obj[key] || '';
    sel.addEventListener('change', () => { obj[key] = sel.value; markDirty(); if (onChange) onChange(); });
    wrap.appendChild(sel);
    return wrap;
  }

  // ---------- project mockup: pick a device, then an image or live HTML per screen ----------
  const MOCKUP_OPTIONS = [
    { value: 'laptop-phone', label: 'Laptop + phone' },
    { value: 'laptop', label: 'Laptop only' },
    { value: 'phone', label: 'Phone only' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'terminal', label: 'Terminal (code / output text)' },
    { value: 'browser', label: 'Browser window' },
    { value: 'monitor', label: 'Desktop monitor' },
    { value: 'two-phones', label: 'Two phones' },
    { value: 'tablet-phone', label: 'Tablet + phone' },
    { value: 'watch', label: 'Smartwatch' },
    { value: 'image', label: 'Plain image (no device)' },
    { value: 'none', label: 'No mockup (text only)' },
  ];
  const MOCKUP_SCREENS = { 'laptop-phone': ['laptop', 'phone'], laptop: ['laptop'], phone: ['phone'], tablet: ['tablet'], terminal: [], none: [], browser: ['browser'], monitor: ['monitor'], 'two-phones': ['phone', 'phone2'], 'tablet-phone': ['tablet', 'phone'], watch: ['watch'], image: ['image'] };
  const LEGACY_MOCKUP = { web: 'laptop-phone', desktop: 'laptop', mobile: 'phone', ai: 'tablet', backend: 'terminal' };

  function mockupEditor(p) {
    if (!p.mockup) p.mockup = (p.mobileImage || !p.desktopImage) ? (LEGACY_MOCKUP[p.category] || 'laptop-phone') : (p.category === 'web' ? 'laptop' : LEGACY_MOCKUP[p.category] || 'laptop');
    p.screens = p.screens || {};
    const box = el('div', 'mockup-editor');
    const inner = el('div');
    box.append(selectField(p, 'mockup', 'Mockup', MOCKUP_OPTIONS, draw), inner);

    function draw() {
      inner.innerHTML = '';
      if (p.mockup === 'terminal') {
        inner.appendChild(textField(p, 'code', 'Terminal text', { multiline: true, code: true, hint: 'Shown in the terminal window, e.g. a request and its JSON response.' }));
        return;
      }
      MOCKUP_SCREENS[p.mockup].forEach((kind) => {
        const s = p.screens[kind] = p.screens[kind] || {};
        // carry over older screenshots
        if (!s.image && kind === 'laptop' && p.desktopImage) s.image = p.desktopImage;
        if (!s.image && kind === 'phone' && p.mobileImage) s.image = p.mobileImage;
        if (!s.type) s.type = 'image';
        const card = el('div', 'screen-editor');
        card.appendChild(el('p', 'screen-editor-title', ({ phone2: 'Second phone', image: 'Image' }[kind] || kind[0].toUpperCase() + kind.slice(1)) + ' screen'));
        const body = el('div');
        card.append(selectField(s, 'type', 'Show', [{ value: 'image', label: 'Screenshot / image' }, { value: 'html', label: 'HTML (live UI)' }], fill), body);
        function fill() {
          body.innerHTML = '';
          if (s.type === 'html') {
            body.appendChild(textField(s, 'html', 'HTML', { multiline: true, code: true, hint: 'A full mini page: HTML with <style> and <script>. Runs sandboxed inside the device.' }));
          } else {
            body.appendChild(imageField(s, 'image', 'Image'));
          }
        }
        fill();
        inner.appendChild(card);
      });
    }
    draw();
    return box;
  }

  // Image: preview + link box + Upload (to Cloudinary via the backend) + Remove.
  function imageField(obj, key, label) {
    const wrap = el('div', 'field');
    wrap.appendChild(el('span', null, label));
    const row = el('div', 'img-field');
    const preview = el('div', 'img-preview');
    const right = el('div');
    const input = el('input');
    input.type = 'text';
    input.placeholder = 'Image link, or upload one';
    input.value = obj[key] || '';
    const status = el('small');

    function show() {
      const v = obj[key];
      preview.style.backgroundImage = v ? 'url("' + String(v).replace(/["\\]/g, '') + '")' : '';
    }
    input.addEventListener('input', () => { obj[key] = input.value.trim(); show(); markDirty(); });

    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      status.textContent = 'Uploading…';
      if (DEV) {
        const f = file.files[0];
        if (f.size > 1.5 * 1024 * 1024) { status.textContent = 'Dev mode: pick an image under 1.5 MB'; file.value = ''; return; }
        const reader = new FileReader();
        reader.onload = () => {
          obj[key] = reader.result;
          input.value = '(image added in dev mode)';
          show();
          markDirty();
          status.textContent = 'Added ✓ (dev mode)';
        };
        reader.readAsDataURL(f);
        file.value = '';
        return;
      }
      const form = new FormData();
      form.append('image', file.files[0]);
      try {
        const r = await api('/api/content/upload', { method: 'POST', body: form });
        if (r.status === 401) return logout('Your login expired. Please log in again.');
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.url) throw new Error(res.message || 'Upload failed');
        obj[key] = res.url;
        input.value = res.url;
        show();
        markDirty();
        status.textContent = 'Uploaded ✓';
      } catch (err) {
        status.textContent = err.message || 'Upload failed';
      }
      file.value = '';
    });

    const actions = el('div', 'img-actions');
    actions.append(
      btn('Upload image', () => file.click()),
      btn('Remove', () => { obj[key] = ''; input.value = ''; show(); markDirty(); }, 'btn-danger')
    );
    right.append(input, actions, status, file);
    row.append(preview, right);
    wrap.appendChild(row);
    show();
    return wrap;
  }

  // Raw JSON editor for advanced, nested data (e.g. project docs / code / AI demo)
  function jsonField(obj, keys, label, hint) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, label));
    const ta = el('textarea', 'code');
    const pick = {};
    keys.forEach((k) => { if (obj[k] !== undefined) pick[k] = obj[k]; });
    ta.value = JSON.stringify(pick, null, 2);
    const msg = el('small', null, hint || '');
    ta.addEventListener('input', () => {
      try {
        const parsed = JSON.parse(ta.value || '{}');
        keys.forEach((k) => { delete obj[k]; });
        Object.keys(parsed).forEach((k) => { if (keys.includes(k)) obj[k] = parsed[k]; });
        msg.textContent = hint || '';
        msg.style.color = '';
        markDirty();
      } catch (e) {
        msg.textContent = 'Not valid JSON yet — fix it before saving.';
        msg.style.color = 'var(--danger)';
      }
    });
    wrap.append(ta, msg);
    return wrap;
  }

  // ---------- list editor: add / remove / reorder items ----------
  function listEditor(arr, opts) {
    const box = el('div');
    if (openLast) { opts.openIndex = arr.length - 1; openLast = false; }
    function render() {
      box.innerHTML = '';
      arr.forEach((item, i) => {
        const d = el('details', 'item');
        if (opts.openIndex === i) d.open = true;
        const sum = el('summary');
        const label = el('span', 'item-label', opts.label(item) || 'Untitled');
        sum.append(el('span', 'item-num', String(i + 1).padStart(2, '0')), label);
        const body = el('div', 'item-body');
        opts.fields(item, body, (v) => { label.textContent = v || 'Untitled'; });
        const tools = el('div', 'item-tools');
        if (i > 0) tools.appendChild(btn('↑ Move up', () => { move(i, i - 1); }));
        if (i < arr.length - 1) tools.appendChild(btn('↓ Move down', () => { move(i, i + 1); }));
        tools.appendChild(btn('Delete', () => {
          if (!confirm('Delete "' + (opts.label(item) || 'this item') + '"?')) return;
          arr.splice(i, 1); opts.openIndex = -1; markDirty(); render();
        }, 'btn-danger'));
        body.appendChild(tools);
        d.append(sum, body);
        d.addEventListener('toggle', () => { if (d.open) opts.openIndex = i; });
        box.appendChild(d);
      });
      const add = el('div', 'add-row');
      add.appendChild(btn('+ Add ' + opts.noun, () => {
        arr.push(opts.blank());
        opts.openIndex = arr.length - 1;
        markDirty();
        render();
      }, 'btn-primary'));
      box.appendChild(add);
    }
    function move(a, b) {
      const [x] = arr.splice(a, 1);
      arr.splice(b, 0, x);
      opts.openIndex = b;
      markDirty();
      render();
    }
    render();
    return box;
  }

  // ---------- blocks editor: text / image / image row, in reading order ----------
  function normalizeBlocks(arr) {
    for (let i = 0; i < arr.length; i++) {
      const b = arr[i];
      if (typeof b === 'string') arr[i] = { type: 'text', text: b };
      else if (b && !b.type) arr[i] = Object.assign({ type: b.images ? 'images' : 'image' in b ? 'image' : 'text' }, b);
    }
    return arr;
  }

  function blocksEditor(arr) {
    normalizeBlocks(arr);
    const box = el('div');
    const NAMES = { heading: 'Subheading', text: 'Text', image: 'Image', images: 'Image row' };
    function render() {
      box.innerHTML = '';
      arr.forEach((b, i) => {
        const card = el('div', 'block');
        const head = el('div', 'block-head');
        head.appendChild(el('span', 'block-type', NAMES[b.type] || b.type));
        const tools = el('div', 'item-tools');
        if (i > 0) tools.appendChild(btn('↑', () => move(i, i - 1)));
        if (i < arr.length - 1) tools.appendChild(btn('↓', () => move(i, i + 1)));
        tools.appendChild(btn('Delete', () => { arr.splice(i, 1); markDirty(); render(); }, 'btn-danger'));
        head.appendChild(tools);
        card.appendChild(head);
        if (b.type === 'heading') {
          card.appendChild(textField(b, 'text', 'Subheading', { hint: 'Also shows under this section in the left panel.' }));
        } else if (b.type === 'text') {
          card.appendChild(textField(b, 'text', 'Text', { multiline: true, hint: 'Leave an empty line between paragraphs.' }));
        } else if (b.type === 'image') {
          card.appendChild(imageField(b, 'image', 'Image'));
          card.appendChild(textField(b, 'caption', 'Caption (optional)'));
        } else if (b.type === 'images') {
          b.images = b.images || [];
          const holder = b.images.map((src) => ({ src }));
          const sync = () => { b.images = holder.map((h) => h.src || ''); };
          const wrap = el('div');
          function renderRow() {
            wrap.innerHTML = '';
            holder.forEach((h, j) => {
              const f = imageField(h, 'src', 'Image ' + (j + 1));
              f.addEventListener('input', sync);
              f.addEventListener('click', () => setTimeout(sync, 0));
              const rm = btn('Remove from row', () => { holder.splice(j, 1); sync(); markDirty(); renderRow(); }, 'btn-danger');
              f.appendChild(rm);
              wrap.appendChild(f);
            });
            wrap.appendChild(btn('+ Add image to row', () => { holder.push({ src: '' }); sync(); markDirty(); renderRow(); }));
          }
          // keep b.images in step after uploads too
          const obs = new MutationObserver(sync);
          obs.observe(wrap, { subtree: true, attributes: true, attributeFilter: ['style'] });
          renderRow();
          card.appendChild(wrap);
        }
        box.appendChild(card);
      });
      const add = el('div', 'add-row');
      add.append(
        btn('+ Subheading', () => { arr.push({ type: 'heading', text: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Text', () => { arr.push({ type: 'text', text: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Image', () => { arr.push({ type: 'image', image: '', caption: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Image row', () => { arr.push({ type: 'images', images: ['', ''] }); markDirty(); render(); }, 'btn-primary')
      );
      box.appendChild(add);
    }
    function move(a, b) {
      const [x] = arr.splice(a, 1);
      arr.splice(b, 0, x);
      markDirty();
      render();
    }
    render();
    return box;
  }

  // ---------- panels ----------
  const TYPE_NAMES = {
    intro: 'Intro', experience: 'Experience', projects: 'Projects', vlog: 'Vlog',
    blog: 'Blog', achievements: 'Achievements', custom: 'Custom section',
  };

  function help(text) { return el('p', 'panel-help', text); }

  // Subheadings of a section = the items listed under it in the site's left panel.
  const SUBS = {
    experience: { key: 'experience', tab: 'experience', noun: 'experience', label: (x) => x.role, blank: () => ({ date: '', role: 'New role', org: '', description: '' }) },
    projects: { key: 'projects', tab: 'projects', noun: 'project', label: (x) => x.title, blank: () => ({ category: 'web', title: 'New project', description: '', desktopImage: '', mobileImage: '' }) },
    vlog: { key: 'vlogs', tab: 'vlogs', noun: 'vlog', label: (x) => x.title, blank: () => ({ title: 'New vlog', date: '', description: '', video: '', thumbnail: '' }) },
    blog: { key: 'blogs', tab: 'blogs', noun: 'post', label: (x) => x.title, blank: () => ({ title: 'New post', date: new Date().toISOString().slice(0, 10), readTime: '', excerpt: '', cover: '', body: [{ type: 'text', text: '' }] }) },
    achievements: { key: 'achievements', tab: 'achievements', noun: 'achievement', label: (x) => x.title, blank: () => ({ title: 'New achievement', description: '', eventDate: '', imageUrl: '' }) },
  };

  function subList(s) {
    const wrap = el('div', 'sec-subs');
    let items = [];
    let goTo;
    let addFn;
    let noun;
    if (s.type === 'custom') {
      s.body = s.body || [];
      items = s.body.filter((b) => b && b.type === 'heading').map((b) => b.text);
      goTo = () => open('sec:' + s.id);
      noun = 'subheading';
      addFn = () => { s.body.push({ type: 'heading', text: 'New subheading' }, { type: 'text', text: '' }); goTo(); };
    } else if (SUBS[s.type]) {
      const cfg = SUBS[s.type];
      const arr = data[cfg.key] = data[cfg.key] || [];
      items = arr.map(cfg.label);
      goTo = () => open(cfg.tab);
      noun = cfg.noun;
      addFn = () => { arr.push(cfg.blank()); openLast = true; goTo(); };
    } else {
      return wrap;    // intro has no subheadings
    }
    const ul = el('ul');
    items.forEach((label, i) => {
      const li = el('li');
      const a = el('button', 'sec-sub', (String(i + 1)) + '. ' + (label || 'Untitled'));
      a.type = 'button';
      a.addEventListener('click', goTo);
      li.appendChild(a);
      ul.appendChild(li);
    });
    if (!items.length) ul.appendChild(el('li', 'sec-sub-empty', 'No subheadings yet'));
    wrap.appendChild(ul);
    wrap.appendChild(btn('+ Add ' + noun, () => { addFn(); markDirty(); }));
    return wrap;
  }

  const panels = {
    sections(panel) {
      panel.appendChild(help('Rename, reorder, show or hide the sections on your home page, or add a new section of your own. The items under each section are its subheadings in the left panel.'));
      const list = el('div');
      function render() {
        list.innerHTML = '';
        data.sections.forEach((s, i) => {
          const row = el('div', 'sec-row');
          row.appendChild(el('span', 'item-num', String(i + 1).padStart(2, '0')));
          const mid = el('div');
          const name = el('input');
          name.type = 'text';
          name.value = s.title || '';
          name.setAttribute('aria-label', 'Section title');
          name.addEventListener('input', () => { s.title = name.value; markDirty(); buildTabs(); });
          mid.append(name, el('span', 'sec-type', TYPE_NAMES[s.type] || s.type));
          const tools = el('div', 'sec-row-tools');
          const tog = el('label', 'toggle');
          const cb = el('input');
          cb.type = 'checkbox';
          cb.checked = s.visible !== false;
          cb.addEventListener('change', () => { s.visible = cb.checked; markDirty(); buildTabs(); });
          tog.append(cb, document.createTextNode('Show'));
          tools.appendChild(tog);
          if (i > 0) tools.appendChild(btn('↑', () => { move(i, i - 1); }));
          if (i < data.sections.length - 1) tools.appendChild(btn('↓', () => { move(i, i + 1); }));
          if (s.type === 'custom') {
            tools.appendChild(btn('Delete', () => {
              if (!confirm('Delete the section "' + s.title + '"?')) return;
              data.sections.splice(i, 1); markDirty(); buildTabs(); render();
            }, 'btn-danger'));
          }
          row.append(mid, tools);
          row.appendChild(subList(s));
          list.appendChild(row);
        });
      }
      function move(a, b) {
        const [x] = data.sections.splice(a, 1);
        data.sections.splice(b, 0, x);
        markDirty(); buildTabs(); render();
      }
      render();
      panel.appendChild(list);
      const add = el('div', 'add-row');
      add.appendChild(btn('+ Add new section', () => {
        const id = 'section-' + Date.now().toString(36);
        data.sections.push({ id, type: 'custom', title: 'New section', visible: true, body: [{ type: 'text', text: '' }] });
        markDirty();
        buildTabs();
        open('sec:' + id);
      }, 'btn-primary'));
      panel.appendChild(add);
    },

    intro(panel) {
      panel.appendChild(help('Your short introduction at the top of the home page.'));
      panel.appendChild(textField(data.intro, 'text', 'Intro text', {
        multiline: true,
        hint: 'Put words in [square brackets](u) to underline them, e.g. [open to work](u).',
      }));
      panel.appendChild(imageField(data.intro, 'photo', 'Profile photo'));
      data.resume = data.resume || { url: '' };
      data.links = data.links || {};
      panel.appendChild(el('h3', 'sub-title', 'Toolbar links'));
      panel.appendChild(textField(data.links, 'linkedin', 'LinkedIn URL', { type: 'url', hint: 'Full link, e.g. https://www.linkedin.com/in/your-name. Leave empty to hide the button.' }));
      panel.appendChild(textField(data.links, 'x', 'X (Twitter) URL', { type: 'url' }));
      panel.appendChild(textField(data.links, 'github', 'GitHub URL', { type: 'url' }));
      panel.appendChild(textField(data.resume, 'url', 'Fallback resume link', { hint: 'Used only when the backend is offline. Manage resumes in the Resume tab.' }));
    },

    experience(panel) {
      panel.appendChild(help('Jobs, internships and freelance work. Newest first; the first one starts open.'));
      panel.appendChild(listEditor(data.experience, {
        noun: 'experience',
        label: (x) => x.role,
        blank: () => ({ date: '', role: 'New role', org: '', description: '' }),
        fields: (x, body, setLabel) => {
          body.append(
            textField(x, 'role', 'Role', { onInput: setLabel }),
            textField(x, 'org', 'Company · place'),
            textField(x, 'date', 'Dates', { hint: 'e.g. 2024 — Present' }),
            textField(x, 'description', 'Description', { multiline: true })
          );
        },
      }));
    },

    projects(panel) {
      panel.appendChild(help('Projects and their categories. The category decides the mockup: web = laptop + phone, mobile = phone, desktop = laptop, backend = terminal, ai = tablet demo.'));
      panel.appendChild(el('h2', null, 'Categories'));
      panel.appendChild(listEditor(data.projectCategories, {
        noun: 'category',
        label: (c) => c.label,
        blank: () => ({ id: 'new', label: 'New category' }),
        fields: (c, body, setLabel) => {
          body.append(
            textField(c, 'label', 'Name', { onInput: setLabel }),
            textField(c, 'id', 'Id', { hint: 'Short unique id, e.g. web, ai, backend' })
          );
        },
      }));
      panel.appendChild(el('h2', null, 'Projects'));
      panel.appendChild(listEditor(data.projects, {
        noun: 'project',
        label: (p) => p.title,
        blank: () => ({ category: 'web', title: 'New project', description: '', mockup: 'laptop-phone', screens: {} }),
        fields: (p, body, setLabel) => {
          body.append(
            textField(p, 'title', 'Title', { onInput: setLabel }),
            (() => {
              const tog = el('label', 'toggle show-home');
              const cb = el('input');
              cb.type = 'checkbox';
              cb.checked = p.showOnHome !== false;
              cb.addEventListener('change', () => { p.showOnHome = cb.checked; markDirty(); });
              tog.append(cb, document.createTextNode(' Show on home page (always listed on the Projects page)'));
              return tog;
            })(),
            selectField(p, 'category', 'Category', data.projectCategories.map((c) => ({ value: c.id, label: c.label }))),
            textField(p, 'description', 'Description', { multiline: true }),
            mockupEditor(p),
            jsonField(p, ['docs'], 'Details page (JSON)',
              'Status, dates (role), stack, liveUrl, repoUrl, overview list, setup sections.')
          );
        },
      }));
    },

    vlogs(panel) {
      panel.appendChild(help('Your vlogs. Paste a YouTube embed link (youtube.com/embed/…) to play the video on the vlog page.'));
      panel.appendChild(listEditor(data.vlogs, {
        noun: 'vlog',
        label: (v) => v.title,
        blank: () => ({ title: 'New vlog', date: '', description: '', video: '', thumbnail: '' }),
        fields: (v, body, setLabel) => {
          body.append(
            textField(v, 'title', 'Title', { onInput: setLabel }),
            textField(v, 'date', 'Date', { hint: 'Any text, e.g. Dec 2026 or Coming soon' }),
            textField(v, 'description', 'Description', { multiline: true }),
            textField(v, 'video', 'YouTube embed link', { type: 'url', hint: 'e.g. https://www.youtube.com/embed/VIDEO_ID' }),
            imageField(v, 'thumbnail', 'Thumbnail')
          );
        },
      }));
    },

    blogs(panel) {
      panel.appendChild(help('Blog posts. Build each post from text, image and image-row blocks, in the exact order you want them.'));
      panel.appendChild(listEditor(data.blogs, {
        noun: 'post',
        label: (b) => b.title,
        blank: () => ({ title: 'New post', date: new Date().toISOString().slice(0, 10), readTime: '', excerpt: '', cover: '', body: [{ type: 'text', text: '' }] }),
        fields: (b, body, setLabel) => {
          b.body = b.body || [];
          body.append(
            textField(b, 'title', 'Title', { onInput: setLabel }),
            textField(b, 'date', 'Date', { type: 'date' }),
            textField(b, 'readTime', 'Read time', { hint: 'e.g. 3 min read' }),
            textField(b, 'excerpt', 'Short summary (home page)', { multiline: true }),
            imageField(b, 'cover', 'Cover image (optional)')
          );
          body.appendChild(el('span', 'block-type', 'Post content'));
          body.appendChild(blocksEditor(b.body));
        },
      }));
    },

    achievements(panel) {
      panel.appendChild(help('Awards, certificates and milestones. The photo shows when an achievement is opened.'));
      panel.appendChild(listEditor(data.achievements, {
        noun: 'achievement',
        label: (a) => a.title,
        blank: () => ({ title: 'New achievement', description: '', eventDate: '', imageUrl: '' }),
        fields: (a, body, setLabel) => {
          body.append(
            textField(a, 'title', 'Title', { onInput: setLabel }),
            textField(a, 'eventDate', 'Date', { type: 'date' }),
            textField(a, 'description', 'Description', { multiline: true }),
            imageField(a, 'imageUrl', 'Photo (optional)')
          );
        },
      }));
    },
  };

  // ---------- Chats: every visitor's chat, one session per visit ----------
  // Tabs with private data (Chats, Resume) need the real admin password,
  // even in dev mode. Returns true when logged in.
  function loginGate(panel, tabId, why) {
    if (token) return true;
    const form = el('form', 'chats-login');
    form.appendChild(el('p', 'muted', why));
    const pw = el('input');
    pw.type = 'password';
    pw.placeholder = 'Password';
    pw.autocomplete = 'current-password';
    const go = el('button', 'btn btn-primary', 'Continue');
    go.type = 'submit';
    const err = el('p', 'error');
    form.append(pw, go, err);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      go.disabled = true;
      err.textContent = '';
      try {
        const r = await fetch(API + '/api/auth/login', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
          body: JSON.stringify({ password: pw.value }),
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.token) throw new Error(res.error || 'Wrong password');
        token = res.token;
        sessionStorage.setItem(TOKEN_KEY, token);
        open(tabId);
      } catch (ex) {
        err.textContent = ex.message === 'Failed to fetch' ? 'Cannot reach the server. Is the backend running?' : ex.message;
        go.disabled = false;
      }
    });
    panel.appendChild(form);
    return false;
  }

  // ---------- Resume: upload several, pick the active one ----------
  async function resumePanel(panel) {
    panel.appendChild(help('Upload resumes (PDF), then pick one with “Make active”. The active one is what visitors download and what the chat AI reads.'));
    if (!loginGate(panel, 'resume', 'Enter your admin password to manage resumes.')) return;

    const up = el('form', 'resume-upload');
    const file = el('input');
    file.type = 'file';
    file.accept = 'application/pdf';
    const go = el('button', 'btn btn-primary', 'Upload');
    go.type = 'submit';
    const msg = el('p', 'muted');
    up.append(file, go, msg);
    panel.appendChild(up);

    const list = el('div', 'resume-list');
    panel.appendChild(list);

    up.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!file.files[0]) { msg.textContent = 'Choose a PDF first.'; return; }
      go.disabled = true;
      msg.textContent = 'Uploading and reading the resume for the AI… (up to a minute)';
      const fd = new FormData();
      fd.append('resume', file.files[0]);
        try {
        const r = await fetch(API + '/api/resume', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
        const res = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(res.message || res.error || 'Upload failed');
        open('resume');
      } catch (ex) {
        msg.textContent = ex.message;
        go.disabled = false;
      }
    });

    list.appendChild(el('p', 'muted', 'Loading…'));
    let items = [];
    try {
      const r = await api('/api/resume/all');
      if (r.status === 401) { token = ''; sessionStorage.removeItem(TOKEN_KEY); return open('resume'); }
      items = (await r.json()).data || [];
    } catch (e) {
      list.innerHTML = '';
      list.appendChild(el('p', 'error', 'Could not load resumes. Is the backend running?'));
      return;
    }
    list.innerHTML = '';
    if (!items.length) list.appendChild(el('p', 'muted', 'No resumes yet. Upload one above.'));
    const anyActive = items.some((x) => x.active);
    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    items.forEach((x, i) => {
      const isActive = x.active || (!anyActive && i === 0);
      const row = el('div', 'resume-row' + (isActive ? ' is-active' : ''));
      const info = el('div', 'resume-info');
      info.append(
        el('span', 'resume-name', x.originalName || 'Resume.pdf'),
        el('span', 'resume-meta', [fmt.format(new Date(x.updatedAt)), x.size ? Math.round(x.size / 1024) + ' KB' : '', x.hasText ? 'AI can read it' : 'AI text not extracted yet'].filter(Boolean).join(' · '))
      );
      const tools = el('div', 'resume-tools');
      if (isActive) tools.appendChild(el('span', 'resume-badge', 'Active'));
      if (!x.active) tools.appendChild(btn('Make active', async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = 'Activating…';
        const r = await api('/api/resume/' + x._id + '/activate', { method: 'PUT' });
        if (r.ok) open('resume'); else { b.disabled = false; b.textContent = 'Make active'; }
      }));
      tools.appendChild(btn('Delete', async () => {
        if (!confirm('Delete "' + (x.originalName || 'this resume') + '"? This cannot be undone.')) return;
        const r = await api('/api/resume/' + x._id, { method: 'DELETE' });
        if (r.ok) open('resume');
      }, 'btn-danger'));
      row.append(info, tools);
      list.appendChild(row);
    });
    const view = el('a', 'admin-back', 'Open the active resume ↗');
    view.href = API + '/api/resume';
    view.target = '_blank';
    view.rel = 'noopener';
    if (items.length) list.appendChild(view);
  }

  // ---------- Meetings: requests from the chat (you reply by email) ----------
  async function meetingsPanel(panel) {
    panel.appendChild(help('Meeting requests visitors sent from the chat. You also get each one by email: just reply to it.'));
    if (!loginGate(panel, 'meetings', 'Enter your admin password to see meeting requests.')) return;
    const list = el('div', 'meet-list');
    panel.appendChild(list);
    list.appendChild(el('p', 'muted', 'Loading…'));
    let items = [];
    try {
      const r = await api('/api/chatbot/meetings');
      if (r.status === 401) { token = ''; sessionStorage.removeItem(TOKEN_KEY); return open('meetings'); }
      items = (await r.json()).data || [];
    } catch (e) {
      list.innerHTML = '';
      list.appendChild(el('p', 'error', 'Could not load requests. Is the backend running?'));
      return;
    }
    list.innerHTML = '';
    if (!items.length) list.appendChild(el('p', 'muted', 'No meeting requests yet.'));
    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const LABEL = { new: 'New', replied: 'Replied', done: 'Done' };
    items.forEach((m) => {
      const row = el('div', 'meet-row is-' + m.status);
      const head = el('div', 'meet-row-head');
      head.append(el('span', 'meet-row-name', m.name), el('span', 'meet-badge', LABEL[m.status] || m.status));
      row.appendChild(head);
      row.appendChild(el('p', 'meet-row-line', '✉ ' + m.email));
      row.appendChild(el('p', 'meet-row-line', '🕒 ' + m.availability));
      if (m.message) row.appendChild(el('p', 'meet-row-msg', m.message));
      row.appendChild(el('p', 'meet-row-date', fmt.format(new Date(m.createdAt))));
      const tools = el('div', 'item-tools');
      const reply = el('a', 'btn btn-sm btn-primary', 'Reply by email');
      reply.href = 'mailto:' + encodeURIComponent(m.email) + '?subject=' + encodeURIComponent('Re: meeting request') + '&body=' + encodeURIComponent('Hi ' + m.name.split(' ')[0] + ',\n\nThanks for reaching out through my portfolio. ');
      tools.appendChild(reply);
      const setStatus = (s) => async () => {
        const r = await api('/api/chatbot/meetings/' + m._id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) });
        if (r.ok) open('meetings');
      };
      if (m.status !== 'replied') tools.appendChild(btn('Mark replied', setStatus('replied')));
      if (m.status !== 'done') tools.appendChild(btn('Mark done', setStatus('done')));
      tools.appendChild(btn('Delete', async () => {
        if (!confirm('Delete this request from ' + m.name + '? This cannot be undone.')) return;
        const r = await api('/api/chatbot/meetings/' + m._id, { method: 'DELETE' });
        if (r.ok) open('meetings');
      }, 'btn-danger'));
      row.appendChild(tools);
      list.appendChild(row);
    });
  }

  async function chatsPanel(panel) {
    panel.appendChild(help('Every conversation from your website chat, grouped by visit. Newest first.'));
    const box = el('div', 'chats');
    panel.appendChild(box);

    if (!loginGate(box, 'chats', 'Enter your admin password to load the chat history.')) return;

    const list = el('div', 'chat-list');
    const view = el('div', 'chat-view');
    view.appendChild(el('p', 'muted', 'Pick a conversation.'));
    const tools = el('div', 'add-row');
    tools.appendChild(btn('↻ Refresh', () => open('chats')));
    panel.insertBefore(tools, box);
    box.append(list, view);
    list.appendChild(el('p', 'muted', 'Loading…'));

    let sessions = [];
    try {
      const r = await api('/api/chatbot/history?limit=100');
      if (r.status === 401) { token = ''; sessionStorage.removeItem(TOKEN_KEY); return open('chats'); }
      const res = await r.json();
      sessions = (res.data || []).filter((x) => x.messages && x.messages.length);
    } catch (e) {
      list.innerHTML = '';
      list.appendChild(el('p', 'error', 'Could not load chats. Is the backend running?'));
      return;
    }

    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    list.innerHTML = '';
    if (!sessions.length) list.appendChild(el('p', 'muted', 'No chats yet.'));

    function show(sess, row) {
      list.querySelectorAll('.chat-row').forEach((r) => r.classList.remove('is-active'));
      row.classList.add('is-active');
      view.innerHTML = '';
      const head = el('div', 'chat-view-head');
      head.appendChild(el('p', 'chat-view-title', fmt.format(new Date(sess.createdAt || sess.lastActivity)) + ' · ' + sess.messages.length + ' messages'));
      head.appendChild(btn('Delete', async () => {
        if (!confirm('Delete this conversation? This cannot be undone.')) return;
        const r = await api('/api/chatbot/history/' + encodeURIComponent(sess._id), { method: 'DELETE' });
        if (r.ok) open('chats');
      }, 'btn-danger'));
      view.appendChild(head);
      const thread = el('div', 'chat-thread');
      sess.messages.forEach((m) => {
        const b = el('div', 'bubble ' + (m.role === 'user' ? 'bubble-user' : 'bubble-bot'));
        b.appendChild(el('p', null, m.content));
        if (m.timestamp) b.appendChild(el('time', null, fmt.format(new Date(m.timestamp))));
        thread.appendChild(b);
      });
      view.appendChild(thread);
      if (sess.feedback && sess.feedback.length) {
        const fb = el('div', 'chat-feedback');
        fb.appendChild(el('p', 'chat-view-title', 'Visitor feedback'));
        sess.feedback.forEach((f) => {
          const r = el('div', 'fb-row is-' + f.rating);
          r.append(el('span', 'fb-mark', f.rating === 'up' ? '👍' : '👎'), el('span', null, (f.question ? '“' + f.question + '” → ' : '') + (f.answer || '').slice(0, 160)));
          fb.appendChild(r);
        });
        view.appendChild(fb);
      }
      if (window.matchMedia('(max-width: 860px)').matches) view.scrollIntoView({ behavior: 'smooth' });
    }

    sessions.forEach((sess, i) => {
      const first = sess.messages.find((m) => m.role === 'user');
      const row = el('button', 'chat-row');
      row.type = 'button';
      row.append(
        el('span', 'chat-row-q', first ? first.content : 'Conversation'),
        el('span', 'chat-row-meta', fmt.format(new Date(sess.lastActivity || sess.updatedAt)) + ' · ' + sess.messages.filter((m) => m.role === 'user').length + ' questions' +
          ((sess.feedback || []).length ? ' · ' + sess.feedback.filter((f) => f.rating === 'up').length + '👍 ' + sess.feedback.filter((f) => f.rating === 'down').length + '👎' : ''))
      );
      row.addEventListener('click', () => show(sess, row));
      list.appendChild(row);
      if (i === 0) show(sess, row);
    });
  }

  function customPanel(section) {
    return (panel) => {
      panel.appendChild(help('Your own section. Add text and images in any order. Show, hide or move it from Sections.'));
      panel.appendChild(textField(section, 'title', 'Section title', { onInput: () => buildTabs() }));
      section.body = section.body || [];
      panel.appendChild(blocksEditor(section.body));
    };
  }

  // ---------- tabs ----------
  const FIXED_TABS = [
    { id: 'sections', label: 'Sections' },
    { id: 'intro', label: 'Intro', type: 'intro' },
    { id: 'experience', label: 'Experience', type: 'experience' },
    { id: 'projects', label: 'Projects', type: 'projects' },
    { id: 'vlogs', label: 'Vlog', type: 'vlog' },
    { id: 'blogs', label: 'Blog', type: 'blog' },
    { id: 'achievements', label: 'Achievements', type: 'achievements' },
    { id: 'resume', label: 'Resume' },
    { id: 'meetings', label: 'Meetings' },
    { id: 'chats', label: 'Chats' },
  ];

  function tabList() {
    const tabs = FIXED_TABS.map((t) => {
      const sec = t.type && data.sections.find((s) => s.type === t.type);
      return Object.assign({}, t, { label: sec ? sec.title : t.label, hidden: sec ? sec.visible === false : false });
    });
    data.sections.filter((s) => s.type === 'custom').forEach((s) => {
      tabs.push({ id: 'sec:' + s.id, label: s.title || 'Untitled', hidden: s.visible === false, custom: true });
    });
    return tabs;
  }

  function buildTabs() {
    const nav = $('adminTabs');
    nav.innerHTML = '';
    tabList().forEach((t) => {
      const b = el('button', 'tab' + (t.id === current ? ' is-active' : '') + (t.hidden ? ' is-hidden-section' : ''));
      b.type = 'button';
      b.appendChild(el('span', null, t.label));
      if (t.hidden) b.appendChild(el('span', 'tag', 'hidden'));
      else if (t.custom) b.appendChild(el('span', 'tag', 'custom'));
      b.addEventListener('click', () => open(t.id));
      nav.appendChild(b);
    });
  }

  function open(id) {
    current = id;
    const panel = $('panel');
    panel.innerHTML = '';
    let render = id === 'chats' ? chatsPanel : id === 'resume' ? resumePanel : id === 'meetings' ? meetingsPanel : panels[id];
    if (!render && id.startsWith('sec:')) {
      const sec = data.sections.find((s) => 'sec:' + s.id === id);
      if (sec) render = customPanel(sec);
    }
    if (!render) { current = 'sections'; render = panels.sections; }
    const tab = tabList().find((t) => t.id === current);
    $('panelTitle').textContent = tab ? tab.label : 'Sections';
    render(panel);
    buildTabs();
    window.scrollTo(0, 0);
  }

  // ---------- auth ----------
  async function loadContent() {
    const devSaved = DEV && localStorage.getItem(DEV_KEY);
    const r = devSaved ? null : await fetch(API + '/api/content').catch(() => null);
    const res = r && r.ok ? await r.json().catch(() => null) : null;
    const merged = JSON.parse(JSON.stringify(window.DEFAULT_CONTENT));
    const saved = devSaved ? JSON.parse(devSaved) : res && res.data;
    if (saved) Object.keys(saved).forEach((k) => { if (saved[k] != null) merged[k] = saved[k]; });
    if (false) Object.keys(res.data).forEach((k) => { if (res.data[k] != null) merged[k] = res.data[k]; });
    // make sure every list exists
    ['sections', 'experience', 'projectCategories', 'projects', 'vlogs', 'blogs', 'achievements'].forEach((k) => {
      if (!Array.isArray(merged[k])) merged[k] = [];
    });
    merged.intro = merged.intro || { text: '', photo: '' };
    return merged;
  }

  async function enter() {
    data = await loadContent();
    $('loginView').hidden = true;
    $('adminView').hidden = false;
    setState('');
    open('sections');
  }

  function logout(message) {
    token = '';
    sessionStorage.removeItem(TOKEN_KEY);
    api('/api/auth/logout').catch(() => {});
    dirty = false;
    $('adminView').hidden = true;
    $('loginView').hidden = false;
    $('loginError').textContent = message || '';
    $('loginPassword').value = '';
    $('loginPassword').focus();
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('loginPassword').value;
    $('loginBtn').disabled = true;
    $('loginError').textContent = '';
    try {
      const r = await fetch(API + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: pw }),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.token) throw new Error(res.error || res.message || 'Wrong password');
      token = res.token;
      sessionStorage.setItem(TOKEN_KEY, token);
      $('loginPassword').value = '';
      await enter();
    } catch (err) {
      $('loginError').textContent = err.message === 'Failed to fetch'
        ? 'Cannot reach the server. Is the backend running?'
        : err.message;
    } finally {
      $('loginBtn').disabled = false;
    }
  });

  $('saveBtn').addEventListener('click', save);
  $('logoutBtn').addEventListener('click', () => {
    if (DEV) return;   // dev mode: this button resets local changes instead
    if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return;
    logout();
  });

  // Already logged in this browser tab?
  (async function init() {
    if (DEV) {
      document.body.classList.add('dev-mode');
      $('logoutBtn').textContent = 'Reset dev changes';
      $('logoutBtn').onclick = (e) => {
        if (!confirm('Throw away all changes saved in this browser?')) return;
        localStorage.removeItem(DEV_KEY);
        dirty = false;
        location.reload();
      };
      return enter();
    }
    // Always ask for the password when the admin page is opened:
    // forget any login from earlier in this tab.
    token = '';
    sessionStorage.removeItem(TOKEN_KEY);
  })();
})();
