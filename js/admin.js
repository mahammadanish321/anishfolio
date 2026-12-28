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
    if (opts.placeholder) input.placeholder = opts.placeholder;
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

    // Live preview of the mockup (same look as the website), refreshed as you edit.
    const pv = el('div', 'mockup-preview');
    pv.appendChild(el('p', 'screen-editor-title', 'Preview'));
    const frame = el('iframe');
    frame.title = 'Mockup preview';
    frame.loading = 'lazy';
    frame.src = 'mockup-preview.html?v=1';
    pv.appendChild(frame);
    box.appendChild(pv);
    let ready = false;
    let timer = null;
    const send = () => {
      if (!ready || !frame.contentWindow) return;
      frame.contentWindow.postMessage({ type: 'mockup-preview', project: JSON.parse(JSON.stringify(p)) }, location.origin);
    };
    window.addEventListener('message', (e) => {
      if (e.source === frame.contentWindow && e.data && e.data.type === 'mockup-preview-ready') { ready = true; send(); }
    });
    const later = () => { clearTimeout(timer); timer = setTimeout(send, 400); };
    box.addEventListener('input', later);
    box.addEventListener('change', later);
    // image uploads / removals don't always fire input events
    new MutationObserver(later).observe(box, { subtree: true, attributes: true, attributeFilter: ['src'] });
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

  // Two-way choice (e.g. text or HTML); shows only the chosen fields.
  function modeSwitch(obj, options, builders) {
    const box = el('div', 'mode-box');
    const bar = el('div', 'mode-switch');
    const body = el('div', 'mode-body');
    const draw = () => {
      bar.innerHTML = '';
      options.forEach(([v, label]) => {
        const b = btn(label, () => { obj.mode = v; markDirty(); draw(); }, obj.mode === v ? 'is-on' : '');
        bar.appendChild(b);
      });
      body.innerHTML = '';
      builders[obj.mode]().forEach((n) => body.appendChild(n));
    };
    draw();
    box.append(bar, body);
    return box;
  }

  // Array of short strings edited one per line.
  function linesField(obj, key, label, placeholder, hint) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, label));
    const ta = el('textarea');
    ta.rows = 5;
    ta.placeholder = placeholder || '';
    ta.value = (Array.isArray(obj[key]) ? obj[key] : []).join('\n');
    ta.addEventListener('input', () => { obj[key] = ta.value.split('\n').map((x) => x.trim()).filter(Boolean); markDirty(); });
    wrap.append(ta, el('small', null, hint || ''));
    return wrap;
  }

  // Raw HTML box (cleaned when shown on the site).
  function htmlField(obj, key, label, hint) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, label));
    const ta = el('textarea', 'code');
    ta.rows = 6;
    ta.placeholder = '<p>Hello <b>world</b></p>';
    ta.value = obj[key] || '';
    ta.addEventListener('input', () => { obj[key] = ta.value; markDirty(); });
    wrap.append(ta, el('small', null, hint || ''));
    return wrap;
  }

  // Several images under one key (array of urls). imageField writes arr[j] directly.
  function imagesList(obj, key, label) {
    obj[key] = Array.isArray(obj[key]) ? obj[key] : [];
    const box = el('div', 'field');
    box.appendChild(el('span', null, label));
    const rows = el('div', 'images-list');
    const draw = () => {
      rows.innerHTML = '';
      obj[key].forEach((src, j) => {
        const r = el('div', 'images-list-row');
        r.append(imageField(obj[key], j, 'Photo ' + (j + 2)), btn('Delete this photo', () => { obj[key].splice(j, 1); markDirty(); draw(); }, 'btn-danger'));
        rows.appendChild(r);
      });
      rows.appendChild(btn('+ Add another photo', () => { obj[key].push(''); markDirty(); draw(); }));
    };
    draw();
    box.appendChild(rows);
    return box;
  }

  // Project details page: paste JSON in any shape (with or without a "docs"
  // wrapper, e.g. straight from ChatGPT) or plain HTML.
  function docsField(p) {
    const wrap = el('label', 'field');
    wrap.appendChild(el('span', null, 'Details page (JSON or HTML)'));
    const ta = el('textarea', 'code');
    ta.rows = 14;
    const d = p.docs;
    ta.value = !d ? '' : (Object.keys(d).length === 1 && typeof d.html === 'string') ? d.html : JSON.stringify(d, null, 2);
    const HINT = 'Paste any JSON (overview, features, stack, steps, links… any shape) or HTML. Both are shown neatly on the project page.';
    const msg = el('small', null, HINT);
    const say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? 'var(--danger)' : ''; };
    ta.addEventListener('input', () => {
      let v = ta.value.trim();
      if (!v) { delete p.docs; say(HINT); markDirty(); return; }
      v = v.replace(/^```[a-z]*\s*/i, '').replace(/```$/, '').trim();   // pasted code fences
      if (v.startsWith('<')) { p.docs = { html: v }; say('HTML detected ✓ (scripts and forms are removed for safety)'); markDirty(); return; }
      try {
        let j = JSON.parse(v);
        if (j && typeof j === 'object' && !Array.isArray(j) && j.docs && typeof j.docs === 'object' && Object.keys(j).length === 1) j = j.docs;
        if (Array.isArray(j)) j = { sections: j };
        if (!j || typeof j !== 'object') throw new Error('x');
        p.docs = j;
        say('JSON detected ✓ (' + Object.keys(j).length + ' parts)');
        markDirty();
      } catch (e) {
        say('Not valid JSON yet (or start with < for HTML). Fix it before saving.', true);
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
        if (opts.tag) { const t = opts.tag(item); if (t) sum.appendChild(el('span', 'tag item-tag', t)); }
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
    const NAMES = { heading: 'Subheading', text: 'Text', image: 'Image', images: 'Image row', html: 'HTML', video: 'Video', quote: 'Quote', link: 'Link button' };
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
        } else if (b.type === 'html') {
          card.appendChild(htmlField(b, 'html', 'HTML', 'Any HTML: tables, styled boxes, lists. Scripts are removed for safety. A full page (<html>…) shows in its own frame.'));
        } else if (b.type === 'video') {
          card.appendChild(textField(b, 'url', 'Video link', { hint: 'YouTube, Vimeo or Loom link, or a direct .mp4 file link.' }));
          card.appendChild(textField(b, 'caption', 'Caption (optional)'));
        } else if (b.type === 'quote') {
          card.appendChild(textField(b, 'text', 'Quote', { multiline: true }));
        } else if (b.type === 'link') {
          card.appendChild(textField(b, 'label', 'Button text', { hint: 'e.g. View certificate' }));
          card.appendChild(textField(b, 'url', 'Link (https://…)'));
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
      const add = el('div', 'add-row block-add');
      add.appendChild(el('span', 'block-add-label', 'Add'));
      add.append(
        btn('+ Subheading', () => { arr.push({ type: 'heading', text: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Text', () => { arr.push({ type: 'text', text: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Image', () => { arr.push({ type: 'image', image: '', caption: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Image row', () => { arr.push({ type: 'images', images: ['', ''] }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Video', () => { arr.push({ type: 'video', url: '', caption: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ HTML', () => { arr.push({ type: 'html', html: '' }); markDirty(); render(); }, 'btn-primary'),
        btn('+ Quote', () => { arr.push({ type: 'quote', text: '' }); markDirty(); render(); }),
        btn('+ Link button', () => { arr.push({ type: 'link', label: '', url: '' }); markDirty(); render(); })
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
      s.items = Array.isArray(s.items) ? s.items : [];
      items = s.items.map((x) => x.title);
      goTo = () => open('sec:' + s.id);
      noun = 'entry';
      addFn = () => { s.items.push({ title: 'New entry', subtitle: '', image: '', body: [{ type: 'text', text: '' }] }); goTo(); };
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
    if (!items.length) ul.appendChild(el('li', 'sec-sub-empty', 'Nothing inside yet'));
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
          if (s.type !== 'intro') {
            tools.appendChild(btn('Delete', () => {
              const builtIn = s.type !== 'custom';
              if (!confirm('Delete the section "' + s.title + '"?' + (builtIn ? '\n\nIts items (e.g. your ' + (TYPE_NAMES[s.type] || s.type).toLowerCase() + ' posts) are kept, and you can add the section back any time below.' : ''))) return;
              data.sections.splice(i, 1); markDirty(); buildTabs(); render(); renderAdd();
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
      const add = el('div', 'add-section');
      panel.appendChild(add);
      // New custom section, or bring back a built-in one that was deleted.
      const BUILT_IN = { experience: ['experience', 'Experience'], projects: ['projects', 'Projects'], vlog: ['vlog', 'Vlog'], blog: ['blog', 'Blog'], achievements: ['achievements', 'Achievements'] };
      function renderAdd() {
        add.innerHTML = '';
        add.appendChild(el('h3', 'sub-title', 'Add a section'));
        const row = el('div', 'add-row');
        row.appendChild(btn('+ New custom section', () => {
          const id = 'section-' + Date.now().toString(36);
          data.sections.push({ id, type: 'custom', title: 'New section', visible: true, body: [], items: [] });
          markDirty();
          buildTabs();
          open('sec:' + id);
        }, 'btn-primary'));
        Object.entries(BUILT_IN).forEach(([type, [id, label]]) => {
          if (data.sections.some((x) => x.type === type)) return;
          row.appendChild(btn('+ ' + label, () => {
            data.sections.push({ id, type, title: label, visible: true });
            markDirty(); buildTabs(); render(); renderAdd();
          }));
        });
        add.appendChild(row);
        add.appendChild(el('p', 'muted small-note', 'A custom section works like Projects: give it entries, and each entry has its own text, images, videos and HTML. Deleted built-in sections (Vlog, Blog…) show up here to add back.'));
      }
      renderAdd();
    },

    intro(panel) {
      panel.appendChild(help('Your short introduction at the top of the home page.'));
      const I = data.intro;
      if (!I.mode) I.mode = I.html && !I.text ? 'html' : 'text';
      panel.appendChild(modeSwitch(I, [['text', 'Write text'], ['html', 'Use HTML']], {
        text: () => [textField(I, 'text', 'Intro text', { multiline: true, hint: 'Put words in [square brackets](u) to underline them, e.g. [open to work](u).' })],
        html: () => [htmlField(I, 'html', 'Intro HTML', 'Replaces the intro text on the home page. Scripts are removed.')],
      }));
      panel.appendChild(imageField(I, 'photo', 'Profile photo'));

      data.profile = data.profile || {};
      const P = data.profile;
      if (!P.mode) P.mode = P.html ? 'html' : 'form';
      panel.appendChild(el('h3', 'sub-title', 'Full profile page'));
      panel.appendChild(modeSwitch(P, [['form', 'Fill the form'], ['html', 'Build with HTML']], {
        form: () => [
          textField(P, 'summary', 'Main profile text', { multiline: true, placeholder: 'B.Tech student at … passionate about …', hint: 'The paragraph at the top of profile.html. Empty = keep the current one.' }),
          linesField(P, 'skills', 'Skills & stack', 'One per line, e.g. JavaScript', 'Shown as tags. The chat also uses this list.'),
          linesField(P, 'focus', 'Focus', 'One point per line', 'Shown as a bullet list.'),
        ],
        html: () => [htmlField(P, 'html', 'Profile page HTML', 'Builds the whole profile content (your "Find me online" links stay below it). Scripts are removed.')],
      }));
      data.resume = data.resume || { url: '' };
      panel.appendChild(textField(data.resume, 'url', 'Fallback resume link', { hint: 'Used only when the backend is offline. Manage resumes in the Resume tab.' }));
    },

    links(panel) {
      data.links = data.links || {};
      const L = data.links;
      panel.appendChild(help('Your social profiles and contact details. They show on your profile page under "Find me online", and the chat can share them. Leave a field empty to hide it.'));
      panel.appendChild(el('h3', 'sub-title', 'Toolbar (also shown as buttons on every page)'));
      panel.appendChild(textField(L, 'linkedin', 'LinkedIn', { type: 'url', hint: 'Full link, e.g. https://www.linkedin.com/in/your-name' }));
      panel.appendChild(textField(L, 'x', 'X (Twitter)', { type: 'url' }));
      panel.appendChild(textField(L, 'github', 'GitHub', { type: 'url' }));
      panel.appendChild(el('h3', 'sub-title', 'More profiles'));
      SOCIALS.forEach(([k, label, ph]) => panel.appendChild(textField(L, k, label, { type: k === 'email' ? 'email' : 'url', placeholder: ph })));
      panel.appendChild(el('h3', 'sub-title', 'Other links'));
      panel.appendChild(help('Anything else: a portfolio, a community, a newsletter…'));
      L.custom = Array.isArray(L.custom) ? L.custom : [];
      const list = el('div', 'link-rows');
      const draw = () => {
        list.innerHTML = '';
        L.custom.forEach((c, i) => {
          const row = el('div', 'link-row');
          const name = el('input'); name.type = 'text'; name.placeholder = 'Name, e.g. Kaggle'; name.value = c.label || '';
          name.addEventListener('input', () => { c.label = name.value; markDirty(); });
          const url = el('input'); url.type = 'url'; url.placeholder = 'https://…'; url.value = c.url || '';
          url.addEventListener('input', () => { c.url = url.value; markDirty(); });
          row.append(name, url, btn('Remove', () => { L.custom.splice(i, 1); markDirty(); draw(); }));
          list.appendChild(row);
        });
      };
      draw();
      panel.appendChild(list);
      panel.appendChild(btn('+ Add link', () => { L.custom.push({ label: '', url: '' }); markDirty(); draw(); }));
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
        tag: (p) => (p.draft ? 'Draft' : ''),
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
            (() => {
              const tog = el('label', 'toggle show-home');
              const cb = el('input');
              cb.type = 'checkbox';
              cb.checked = Boolean(p.draft);
              cb.addEventListener('change', () => {
                p.draft = cb.checked;
                markDirty();
                const sum = cb.closest('details') && cb.closest('details').querySelector('summary');
                if (!sum) return;
                let tag = sum.querySelector('.item-tag');
                if (p.draft && !tag) { tag = el('span', 'tag item-tag', 'Draft'); sum.appendChild(tag); }
                if (!p.draft && tag) tag.remove();
              });
              tog.append(cb, document.createTextNode(' Draft: only visible here in admin (hidden from the site and the chat)'));
              return tog;
            })(),
            selectField(p, 'category', 'Category', data.projectCategories.map((c) => ({ value: c.id, label: c.label }))),
            textField(p, 'description', 'Description', { multiline: true }),
            mockupEditor(p),
            docsField(p)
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
      panel.appendChild(help('Awards, certificates and milestones. The photos show when an achievement is opened.'));
      panel.appendChild(listEditor(data.achievements, {
        noun: 'achievement',
        label: (a) => a.title,
        blank: () => ({ title: 'New achievement', description: '', eventDate: '', imageUrl: '' }),
        fields: (a, body, setLabel) => {
          body.append(
            textField(a, 'title', 'Title', { onInput: setLabel }),
            textField(a, 'eventDate', 'Date', { type: 'date' }),
            textField(a, 'description', 'Description', { multiline: true }),
            imageField(a, 'imageUrl', 'Photo (optional)'),
            imagesList(a, 'images', 'More photos (optional)')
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
  // ---------- Password: one or two login passwords ----------
  async function passwordPanel(panel) {
    panel.appendChild(help('Choose one or two passwords for logging in. Either one works. Your master password from the server settings always works too, as a backup if you forget these.'));
    if (!loginGate(panel, 'password', 'Enter your admin password to change passwords.')) return;
    const status = el('p', 'muted', 'Checking…');
    panel.appendChild(status);
    api('/api/auth/passwords').then((r) => (r.status === 401 ? null : r.json())).then((res) => {
      if (!res) { token = ''; sessionStorage.removeItem(TOKEN_KEY); return open('password'); }
      const d = res.data || {};
      status.textContent = 'Now: ' + (d.password1 ? (d.password2 ? 'two passwords set.' : 'one password set.') : 'only the master password.');
    }).catch(() => { status.textContent = 'Could not reach the backend.'; });

    const form = el('form', 'pw-form');
    const field = (label, name, auto, hint) => {
      const w = el('label', 'field');
      w.appendChild(el('span', null, label));
      const i = el('input'); i.type = 'password'; i.name = name; i.autocomplete = auto; i.maxLength = 128;
      w.appendChild(i);
      if (hint) w.appendChild(el('small', 'hint', hint));
      form.appendChild(w);
      return i;
    };
    const cur = field('Current password', 'current', 'current-password', 'Any password that works today.');
    const p1 = field('Password 1', 'p1', 'new-password', 'At least 8 characters.');
    const p1b = field('Repeat password 1', 'p1b', 'new-password');
    const two = el('label', 'toggle');
    const twoCb = el('input'); twoCb.type = 'checkbox';
    two.append(twoCb, document.createTextNode(' Use a second password'));
    form.appendChild(two);
    const box2 = el('div');
    box2.hidden = true;
    form.appendChild(box2);
    const p2 = field('Password 2', 'p2', 'new-password', 'Must be different from password 1.');
    const p2b = field('Repeat password 2', 'p2b', 'new-password');
    box2.append(p2.closest('label'), p2b.closest('label'));
    twoCb.addEventListener('change', () => { box2.hidden = !twoCb.checked; });
    const show = el('label', 'toggle');
    const showCb = el('input'); showCb.type = 'checkbox';
    show.append(showCb, document.createTextNode(' Show passwords'));
    showCb.addEventListener('change', () => form.querySelectorAll('input[type=password], input[data-pw]').forEach((i) => { i.dataset.pw = '1'; i.type = showCb.checked ? 'text' : 'password'; }));
    form.appendChild(show);
    const save = el('button', 'btn btn-primary', 'Save passwords'); save.type = 'submit';
    const msg = el('p', 'muted');
    form.append(save, msg);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'error';
      if (p1.value.length < 8) { msg.textContent = 'Password 1 needs at least 8 characters.'; return; }
      if (p1.value !== p1b.value) { msg.textContent = 'Password 1 and its repeat don’t match.'; return; }
      if (twoCb.checked) {
        if (p2.value.length < 8) { msg.textContent = 'Password 2 needs at least 8 characters.'; return; }
        if (p2.value !== p2b.value) { msg.textContent = 'Password 2 and its repeat don’t match.'; return; }
        if (p2.value === p1.value) { msg.textContent = 'The two passwords must be different.'; return; }
      }
      save.disabled = true;
      msg.className = 'muted'; msg.textContent = 'Saving…';
      try {
        const r = await api('/api/auth/passwords', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword: cur.value, password1: p1.value, password2: twoCb.checked ? p2.value : '' }),
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(res.error || 'Could not save.');
        form.reset(); box2.hidden = true;
        msg.className = 'success'; msg.textContent = (res.message || 'Saved') + '. Use it next time you log in.';
        status.textContent = 'Now: ' + (twoCb.checked ? 'two passwords set.' : 'one password set.');
      } catch (ex) {
        msg.className = 'error'; msg.textContent = ex.message === 'Failed to fetch' ? 'Could not reach the backend.' : ex.message;
      } finally { save.disabled = false; }
    });
    panel.appendChild(form);
  }

  // Today's AI usage vs the limits you set (only you see this).
  function usageCard(u) {
    const L = u.limits, T = u.today;
    const c = el('section', 'dash-card dash-usage');
    c.appendChild(el('h3', 'dash-h', 'AI usage today'));
    c.appendChild(el('p', 'muted', 'Counts reset at midnight (IST). When a limit is reached, the chat asks visitors to email you and the call button says calls are busy. Visitors never see these numbers.'));
    const row = (label, used, max, fmt, hint) => {
      const r = el('div', 'usage-row');
      const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 0;
      const head = el('div', 'usage-head');
      head.append(el('b', null, label), el('span', null, fmt(used) + ' / ' + fmt(max)), el('em', null, fmt(Math.max(0, max - used)) + ' left'));
      const bar = el('div', 'usage-bar' + (pct >= 90 ? ' is-high' : pct >= 70 ? ' is-mid' : ''));
      const fill = el('i'); fill.style.width = pct + '%';
      bar.appendChild(fill);
      r.append(head, bar);
      if (hint) r.appendChild(el('small', 'usage-hint', hint));
      return r;
    };
    const n = (x) => Number(x || 0).toLocaleString();
    const min = (s) => Math.round(Number(s || 0) / 60) + ' min';
    c.append(
      row('Chat replies', T.chats, L.chatsPerDay, (x) => n(x), '1 reply = one visitor question answered'),
      row('Voice calls', T.calls, L.callsPerDay, (x) => n(x), '1 = one call started'),
      row('Call minutes', T.callSeconds, L.callMinutesPerDay * 60, min, 'Total length of all calls today'),
      row('AI tokens', T.aiTokens, L.tokensPerDay, (x) => n(x), '1 token ≈ ¾ of a word · one chat reply uses about 3,000'),
    );
    c.appendChild(el('p', 'muted', T.aiRequests + ' AI requests today. Google’s free tier has its own daily caps per model; these limits keep you under them.'));
    // edit limits
    const form = el('form', 'usage-form');
    [['chatsPerDay', 'Chat answers / day'], ['callsPerDay', 'Voice calls / day'], ['callMinutesPerDay', 'Call minutes / day'], ['tokensPerDay', 'Token budget / day']].forEach(([k, label]) => {
      const lab = el('label');
      lab.appendChild(el('span', null, label));
      const i = el('input'); i.type = 'number'; i.min = '0'; i.name = k; i.value = L[k];
      lab.appendChild(i);
      form.appendChild(lab);
    });
    const save = el('button', 'btn btn-sm', 'Save limits'); save.type = 'submit';
    const msg = el('span', 'muted');
    form.append(save, msg);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {};
      form.querySelectorAll('input').forEach((i) => { body[i.name] = Number(i.value); });
      msg.textContent = 'Saving…';
      try {
        const r = await api('/api/analytics/limits', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        msg.textContent = r.ok ? 'Saved' : 'Could not save';
        if (r.ok) setTimeout(() => open('dashboard'), 600);
      } catch (err) { msg.textContent = 'Could not save'; }
    });
    c.appendChild(form);
    return c;
  }

  // ---------- dashboard: the week at a glance ----------
  async function dashboardPanel(panel, days) {
    days = days === 30 ? 30 : 7;
    if (!loginGate(panel, 'dashboard', 'Enter your admin password to see your stats.')) return;
    const box = el('div', 'dash');
    panel.appendChild(box);
    box.appendChild(el('p', 'muted', 'Loading…'));
    let d;
    try {
      const r = await api('/api/analytics/dashboard?days=' + days);
      if (r.status === 401) { token = ''; sessionStorage.removeItem(TOKEN_KEY); return open('dashboard'); }
      d = await r.json();
      if (!d.ok) throw new Error();
    } catch (e) {
      box.innerHTML = '';
      box.appendChild(el('p', 'error', 'Could not load stats. Is the backend awake?'));
      return;
    }
    box.innerHTML = '';
    const range = el('div', 'meet-filter');
    [7, 30].forEach((n) => {
      const b = el('button', n === days ? 'is-active' : '', 'Last ' + n + ' days');
      b.type = 'button';
      b.addEventListener('click', () => { panel.innerHTML = ''; dashboardPanel(panel, n); });
      range.appendChild(b);
    });
    box.appendChild(range);
    const tiles = el('div', 'dash-tiles');
    [[d.visits, 'Visits'], [d.chats, 'Chats'], [d.calls, 'Voice calls'], [d.requests.length, 'Requests'], [d.unreplied.length, 'Waiting reply'], [d.totalViews, 'All-time views']].forEach(([n, l], i) => {
      const t = el('div', 'dash-tile' + (i === 4 && n ? ' is-alert' : ''));
      t.append(el('b', null, Number(n || 0).toLocaleString()), el('span', null, l));
      tiles.appendChild(t);
    });
    box.appendChild(tiles);
    if (d.usage) box.appendChild(usageCard(d.usage));
    // visits + chats per day
    const max = Math.max(1, ...d.days.map((x) => x.views));
    const chart = el('div', 'dash-chart' + (days === 30 ? ' is-month' : ''));
    d.days.forEach((x) => {
      const col = el('div', 'dash-col');
      col.title = x.day + ': ' + x.views + ' visits, ' + x.chats + ' chats';
      const bar = el('i');
      bar.style.height = Math.round((x.views / max) * 100) + '%';
      const lab = el('small', null, days === 7 ? new Date(x.day).toLocaleDateString('en-IN', { weekday: 'short' }) : x.day.slice(8));
      col.append(el('em', null, String(x.views)), bar, lab);
      chart.appendChild(col);
    });
    box.append(el('h3', 'dash-h', 'Visits per day'), chart);
    const KIND = { meeting: 'Meeting', job: 'Job offer', freelance: 'Freelance', collab: 'Collaboration', question: 'Question', feedback: 'Feedback' };
    const grid = el('div', 'dash-grid');
    const card = (title, rows, empty, go) => {
      const c = el('section', 'dash-card');
      c.appendChild(el('h3', 'dash-h', title));
      if (!rows.length) c.appendChild(el('p', 'muted', empty));
      const ul = el('ul');
      rows.forEach((r) => ul.appendChild(r));
      c.appendChild(ul);
      if (go) c.appendChild(btn(go[0], go[1], "btn-ghost"));
      grid.appendChild(c);
    };
    card('Waiting for your reply', d.unreplied.map((m) => {
      const li = el('li');
      li.append(el('b', null, (KIND[m.kind] || m.kind) + ' · ' + (m.name || 'Visitor')), el('span', 'muted', new Date(m.createdAt).toLocaleDateString() + (m.email ? ' · ' + m.email : '')));
      return li;
    }), 'All caught up.', ['Open requests', () => open('meetings')]);
    card('Most viewed', d.topPages.map((p) => { const li = el('li'); li.append(el('b', null, p.page), el('span', 'muted', p.views + ' views')); return li; }), 'No page views yet.');
    card('Top questions', d.topQuestions.map((q) => { const li = el('li'); li.append(el('b', null, q.text), el('span', 'muted', q.n > 1 ? '×' + q.n : '')); return li; }), 'No chats yet.', ['Open chats', () => open('chats')]);
    box.appendChild(grid);
  }

  async function meetingsPanel(panel) {
    panel.appendChild(help('Requests visitors sent from the chat: meetings, job offers, freelance work, collaborations, questions and site feedback. You also get each one by email: just reply to it.'));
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
    if (!items.length) list.appendChild(el('p', 'muted', 'No requests yet.'));
    const KIND = { meeting: 'Meeting', job: 'Job offer', freelance: 'Freelance', collab: 'Collaboration', question: 'Question', feedback: 'Feedback' };
    const FIELD = { company: 'Company', role: 'Role', type: 'Type', project: 'Project', budget: 'Budget', timeline: 'Timeline', idea: 'Idea', rating: 'Rating' };
    // filter chips by type
    const kinds = [...new Set(items.map((m) => m.kind || 'meeting'))];
    if (kinds.length > 1) {
      const bar = el('div', 'meet-filter');
      let active = 'all';
      const apply = () => {
        bar.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.k === active));
        list.querySelectorAll('.meet-row').forEach((r) => { r.hidden = active !== 'all' && r.dataset.kind !== active; });
      };
      ['all', ...kinds].forEach((k) => {
        const n = k === 'all' ? items.length : items.filter((m) => (m.kind || 'meeting') === k).length;
        const b = el('button', 'btn btn-sm', (k === 'all' ? 'All' : KIND[k] || k) + ' (' + n + ')');
        b.type = 'button'; b.dataset.k = k;
        b.addEventListener('click', () => { active = k; apply(); });
        bar.appendChild(b);
      });
      list.appendChild(bar);
      setTimeout(apply, 0);
    }
    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const LABEL = { new: 'New', replied: 'Replied', done: 'Done' };
    items.forEach((m) => {
      const kind = m.kind || 'meeting';
      const row = el('div', 'meet-row is-' + m.status);
      row.dataset.kind = kind;
      const head = el('div', 'meet-row-head');
      head.append(el('span', 'meet-row-name', m.name || 'Anonymous'), el('span', 'meet-kind is-' + kind, KIND[kind] || kind), el('span', 'meet-badge', LABEL[m.status] || m.status));
      row.appendChild(head);
      if (m.email) row.appendChild(el('p', 'meet-row-line', 'Email: ' + m.email));
      if (m.availability) row.appendChild(el('p', 'meet-row-line', 'Available: ' + m.availability));
      Object.entries(m.details || {}).forEach(([k, v]) => { if (v) row.appendChild(el('p', 'meet-row-line', (FIELD[k] || k) + ': ' + v)); });
      if (m.message) row.appendChild(el('p', 'meet-row-msg', m.message));
      row.appendChild(el('p', 'meet-row-date', fmt.format(new Date(m.createdAt))));
      const tools = el('div', 'item-tools');
      if (m.email) {
        const reply = el('a', 'btn btn-sm btn-primary', 'Reply by email');
        reply.href = 'mailto:' + encodeURIComponent(m.email) + '?subject=' + encodeURIComponent('Re: your ' + (KIND[kind] || 'request').toLowerCase() + ' via my portfolio') + '&body=' + encodeURIComponent('Hi ' + ((m.name || '').split(' ')[0] || 'there') + ',\n\nThanks for reaching out through my portfolio. ');
        tools.appendChild(reply);
      }
      const setStatus = (s) => async () => {
        const r = await api('/api/chatbot/meetings/' + m._id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) });
        if (r.ok) { open('meetings'); refreshBadge(); }
      };
      if (m.status !== 'replied') tools.appendChild(btn('Mark replied', setStatus('replied')));
      if (m.status !== 'done') tools.appendChild(btn('Mark done', setStatus('done')));
      tools.appendChild(btn('Delete', async () => {
        if (!confirm('Delete this request from ' + m.name + '? This cannot be undone.')) return;
        const r = await api('/api/chatbot/meetings/' + m._id, { method: 'DELETE' });
        if (r.ok) { open('meetings'); refreshBadge(); }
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

    // Summary email after each chat (on by default)
    const digest = el('label', 'toggle digest-toggle');
    const dcb = el('input'); dcb.type = 'checkbox'; dcb.checked = true; dcb.disabled = true;
    const dnote = el('span', 'muted', '');
    digest.append(dcb, document.createTextNode(' Email me a summary after each chat'), dnote);
    box.before(digest);   // joins the Refresh row below
    fetch(API + '/api/settings/chatDigest').then((r) => (r.ok ? r.json() : null)).then((res) => {
      dcb.checked = !(res && res.data && res.data.value === 'off');
    }).catch(() => {}).finally(() => { dcb.disabled = false; });
    dcb.addEventListener('change', async () => {
      dcb.disabled = true;
      dnote.textContent = ' Saving…';
      try {
        const r = await api('/api/settings/chatDigest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: dcb.checked ? 'on' : 'off' }) });
        if (!r.ok) throw new Error();
        dnote.textContent = dcb.checked ? ' On' : ' Off';
      } catch (e) {
        dcb.checked = !dcb.checked;
        dnote.textContent = ' Could not save';
      } finally { dcb.disabled = false; }
    });

    const list = el('div', 'chat-list');
    const view = el('div', 'chat-view');
    view.appendChild(el('p', 'muted', 'Pick a conversation.'));
    const tools = el('div', 'add-row');
    tools.appendChild(btn('↻ Refresh', () => open('chats')));
    tools.classList.add('chats-bar');
    panel.insertBefore(tools, box);
    if (digest.isConnected) tools.appendChild(digest);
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
      const vis = sess.visitor ? [sess.visitor.name, sess.visitor.profession, sess.visitor.location].filter(Boolean).join(' · ') : '';
      head.appendChild(el('p', 'chat-view-title', (vis ? vis + ' — ' : '') + fmt.format(new Date(sess.createdAt || sess.lastActivity)) + ' · ' + sess.messages.length + ' messages'));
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
        el('span', 'chat-row-q', (sess.visitor && sess.visitor.name ? sess.visitor.name + ': ' : '') + (first ? first.content : 'Conversation')),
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
      panel.appendChild(help('Your own section, built like Projects: the section has an optional intro, then as many entries as you like. Each entry gets its own title and its own content (text, subheadings, images, videos, HTML, quotes, links), and shows as a sub-item under this section in the site menu. Show, hide or move the section from Sections.'));
      panel.appendChild(textField(section, 'title', 'Section title', { onInput: () => { buildTabs(); $('panelTitle').textContent = section.title || 'Untitled'; } }));

      panel.appendChild(el('h3', 'sub-title', 'Section intro (optional)'));
      panel.appendChild(el('p', 'muted small-note', 'Shown at the top of the section, before the entries.'));
      section.body = section.body || [];
      panel.appendChild(blocksEditor(section.body));

      panel.appendChild(el('h3', 'sub-title', 'Entries'));
      section.items = Array.isArray(section.items) ? section.items : [];
      const list = el('div', 'entry-list');
      panel.appendChild(list);
      const renderEntries = (openIdx) => {
        list.innerHTML = '';
        if (!section.items.length) list.appendChild(el('p', 'muted small-note', 'No entries yet. Add one for each thing in this section, e.g. each certificate, talk or case study.'));
        section.items.forEach((it, i) => {
          it.body = Array.isArray(it.body) ? it.body : [];
          const d = el('details', 'item');
          if (i === openIdx) d.open = true;
          const sum = el('summary');
          sum.append(el('span', 'item-num', String(i + 1).padStart(2, '0')), el('span', 'item-label', it.title || 'Untitled entry'));
          d.appendChild(sum);
          const body = el('div', 'item-body');
          body.appendChild(textField(it, 'title', 'Entry title', { onInput: () => { sum.querySelector('.item-label').textContent = it.title || 'Untitled entry'; } }));
          body.appendChild(textField(it, 'subtitle', 'Short line under the title (optional)', { hint: 'e.g. a date, a role, or one sentence.' }));
          body.appendChild(imageField(it, 'image', 'Cover image (optional)'));
          body.appendChild(el('p', 'block-type entry-content-label', 'Content'));
          body.appendChild(blocksEditor(it.body));
          const tools = el('div', 'item-tools');
          if (i > 0) tools.appendChild(btn('Move up', () => { section.items.splice(i - 1, 0, section.items.splice(i, 1)[0]); markDirty(); renderEntries(i - 1); }));
          if (i < section.items.length - 1) tools.appendChild(btn('Move down', () => { section.items.splice(i + 1, 0, section.items.splice(i, 1)[0]); markDirty(); renderEntries(i + 1); }));
          tools.appendChild(btn('Delete entry', () => { if (!confirm('Delete "' + (it.title || 'this entry') + '"?')) return; section.items.splice(i, 1); markDirty(); renderEntries(); }, 'btn-danger'));
          body.appendChild(tools);
          d.appendChild(body);
          list.appendChild(d);
        });
        const add = el('div', 'add-row');
        add.appendChild(btn('+ Add entry', () => { section.items.push({ title: '', subtitle: '', image: '', body: [{ type: 'text', text: '' }] }); markDirty(); renderEntries(section.items.length - 1); }, 'btn-primary'));
        list.appendChild(add);
      };
      renderEntries();
    };
  }

  const SOCIALS = [
    ['instagram', 'Instagram', 'https://instagram.com/…'],
    ['youtube', 'YouTube', 'https://youtube.com/@…'],
    ['facebook', 'Facebook', 'https://facebook.com/…'],
    ['leetcode', 'LeetCode', 'https://leetcode.com/u/…'],
    ['medium', 'Medium', 'https://medium.com/@…'],
    ['devto', 'Dev.to', 'https://dev.to/…'],
    ['discord', 'Discord', 'https://discord.gg/… or invite link'],
    ['telegram', 'Telegram', 'https://t.me/…'],
    ['website', 'Personal website', 'https://…'],
    ['email', 'Contact email', 'you@email.com'],
  ];

  // ---------- tabs ----------
  const FIXED_TABS = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'sections', label: 'Sections' },
    { id: 'intro', label: 'Intro', type: 'intro' },
    { id: 'links', label: 'Links' },
    { id: 'experience', label: 'Experience', type: 'experience' },
    { id: 'projects', label: 'Projects', type: 'projects' },
    { id: 'vlogs', label: 'Vlog', type: 'vlog' },
    { id: 'blogs', label: 'Blog', type: 'blog' },
    { id: 'achievements', label: 'Achievements', type: 'achievements' },
    { id: 'resume', label: 'Resume' },
    { id: 'meetings', label: 'Requests' },
    { id: 'chats', label: 'Chats' },
    { id: 'password', label: 'Password' },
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

  // New requests waiting: shown as a badge on the Requests tab.
  let newRequests = 0;
  async function refreshBadge() {
    if (!token) return;
    try {
      const r = await api('/api/chatbot/meetings');
      if (!r.ok) return;
      const list = (await r.json()).data || [];
      newRequests = list.filter((m) => (m.status || 'new') === 'new' && m.kind !== 'feedback').length;
      buildTabs();
    } catch (e) { /* ignore */ }
  }

  function buildTabs() {
    const nav = $('adminTabs');
    nav.innerHTML = '';
    // Hidden sections get no tab (turn them back on under Sections to edit them).
    const GROUP = { dashboard: 'Overview', meetings: 'Inbox', chats: 'Inbox', password: 'Account' };
    let lastGroup = '';
    tabList().filter((t) => !t.hidden || t.id === current).forEach((t) => {
      const g = GROUP[t.id] || 'Content';
      if (g !== lastGroup) { nav.appendChild(el('p', 'tab-group', g)); lastGroup = g; }
      const b = el('button', 'tab' + (t.id === current ? ' is-active' : '') + (t.hidden ? ' is-hidden-section' : ''));
      b.type = 'button';
      if (t.id === current) b.setAttribute('aria-current', 'page');
      b.appendChild(el('span', null, t.label));
      if (t.id === 'meetings' && newRequests) b.appendChild(el('span', 'tab-badge', String(newRequests)));
      else if (t.hidden) b.appendChild(el('span', 'tag', 'hidden'));
      else if (t.custom) b.appendChild(el('span', 'tag', 'custom'));
      b.addEventListener('click', () => open(t.id));
      nav.appendChild(b);
    });
  }

  function open(id) {
    current = id;
    const panel = $('panel');
    panel.innerHTML = '';
    let render = id === 'dashboard' ? dashboardPanel : id === 'chats' ? chatsPanel : id === 'resume' ? resumePanel : id === 'meetings' ? meetingsPanel : id === 'password' ? passwordPanel : panels[id];
    if (!render && id.startsWith('sec:')) {
      const sec = data.sections.find((s) => 'sec:' + s.id === id);
      if (sec) render = customPanel(sec);
    }
    if (!render) { current = 'sections'; render = panels.sections; }
    const tab = tabList().find((t) => t.id === current);
    $('panelTitle').textContent = tab ? tab.label : 'Sections';
    // Save only matters on tabs that edit site content
    const noSave = ['dashboard', 'meetings', 'chats', 'password', 'resume'].includes(current);
    $('saveBtn').hidden = noSave;
    $('saveState').hidden = noSave && !dirty;
    document.body.dataset.tab = current;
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
    open(token ? 'dashboard' : 'sections');
    refreshBadge();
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
